import type { Recipe } from '@/types'
import { database, rasterImage } from './supabase'
import { imageBucket, readRecipes } from './recipe-data'

const pageSize = 200

export async function listRecipes(signal: AbortSignal): Promise<Recipe[]> {
    return readRecipes(database(), signal)
}

type RecipeInput = Omit<Recipe, 'id' | 'authorId' | 'createdAt' | 'rating' | 'ratingCount'>

export async function createRecipe(id: string, userId: string, draft: RecipeInput): Promise<string> {
    const client = database()
    const { data: existing, error: readError } = await client.from('recipes')
        .select('id, author_id').eq('id', id).maybeSingle()
    if (readError) throw new Error('Не удалось проверить рецепт. Попробуйте ещё раз.')
    if (existing?.author_id === userId) return id
    if (existing) throw new Error('Этот идентификатор рецепта уже используется.')

    const { image, steps = [], ...recipe } = draft
    if (steps.some((step) => step.image)) {
        const { error } = await client.from('recipe_steps').select('image_path').limit(0)
        if (error?.code === '42703') throw new Error('Для публикации фото шагов нужно обновить схему базы Cookify.')
        if (error) throw new Error('Не удалось проверить поддержку фото шагов. Попробуйте ещё раз.')
    }
    const storage = client.storage.from(imageBucket)
    const { error: coverError } = await storage.upload(`${userId}/${id}`, rasterImage(image), { upsert: true })
    if (coverError) throw new Error('Не удалось загрузить обложку. Проверьте размер файла и подключение.')

    const uploadedImages = new Set<string>()
    const publishedSteps = []
    for (const [index, { image, ...step }] of steps.entries()) {
        if (!image) {
            publishedSteps.push(step)
            continue
        }
        const photo = rasterImage(image)
        const digest = await crypto.subtle.digest('SHA-256', await photo.arrayBuffer())
        const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
        const imagePath = `${userId}/${id}/steps/${hash}`
        if (!uploadedImages.has(imagePath)) {
            const { error } = await storage.upload(imagePath, photo, { upsert: true })
            if (error) throw new Error(`Не удалось загрузить фото шага ${index + 1}. Проверьте размер файла и подключение.`)
            uploadedImages.add(imagePath)
        }
        publishedSteps.push({ ...step, imagePath })
    }
    const payload = { ...recipe, steps: publishedSteps }
    const { data, error } = await client.rpc('publish_recipe', { recipe_id: id, payload })
    if (error?.code === '23505') throw new Error('В каталоге уже есть рецепт с таким названием, ингредиентами и тегами.')
    if (error?.code.startsWith('22') || error?.code === '23514' || error?.code === '23502') {
        throw new Error('Проверьте длину полей, время и количество ингредиентов и шагов.')
    }
    if (error || typeof data !== 'string') throw new Error('Не удалось опубликовать рецепт. Попробуйте ещё раз.')
    return data
}

export async function listFavorites(userId: string, signal: AbortSignal) {
    const client = database()
    const ids = new Set<string>()
    for (let start = 0; ; start += pageSize) {
        const { data, error } = await client.from('favorites').select('recipe_id')
            .eq('user_id', userId).order('recipe_id').range(start, start + pageSize - 1).abortSignal(signal)
        if (error) throw new Error('Не удалось загрузить избранное.')
        for (const row of data) ids.add(row.recipe_id)
        if (data.length < pageSize) return ids
    }
}

export async function setFavorite(userId: string, recipeId: string, value: boolean) {
    const favorites = database().from('favorites')
    const { error } = value
        ? await favorites.upsert({ user_id: userId, recipe_id: recipeId }, {
            onConflict: 'user_id,recipe_id', ignoreDuplicates: true,
        })
        : await favorites.delete().eq('user_id', userId).eq('recipe_id', recipeId)
    if (error) throw new Error('Не удалось обновить избранное. Попробуйте ещё раз.')
}

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Recipe } from '@/types'

export const imageBucket = 'cookify-images'

const catalogColumns = `
    id, author_id, title, description, image_url, cover_path, calories, protein, fat, carbs,
    cook_minutes, display_tags, filters, rating, rating_count, created_at,
    recipe_ingredients(position, name, amount, unit),
    recipe_steps(*)
`

interface RecipeRow {
    id: string
    author_id: string | null
    title: string
    description: string
    image_url: string | null
    cover_path: string | null
    calories: number
    protein: number
    fat: number
    carbs: number
    cook_minutes: number
    display_tags: string[]
    filters: Partial<Recipe['filters']>
    rating: number
    rating_count: number
    created_at: string
    recipe_ingredients: {
        position: number
        name: string
        amount: string | null
        unit: string | null
    }[]
    recipe_steps: {
        position: number
        instruction: string
        timer_seconds: number
        tip: string | null
        warning: string | null
        image_url: string | null
        image_path?: string | null
    }[]
}

function fromRow(client: SupabaseClient, row: RecipeRow): Recipe {
    return {
        id: row.id,
        authorId: row.author_id ?? undefined,
        createdAt: row.created_at,
        title: row.title,
        description: row.description,
        image: row.cover_path
            ? client.storage.from(imageBucket).getPublicUrl(row.cover_path).data.publicUrl
            : row.image_url ?? '',
        calories: row.calories,
        protein: row.protein,
        fat: row.fat,
        carbs: row.carbs,
        cookTime: row.cook_minutes,
        displayTags: row.display_tags,
        filters: { mealType: [], occasions: [], health: [], cuisine: [], taste: [], ...row.filters },
        rating: row.rating,
        ratingCount: row.rating_count,
        ingredients: row.recipe_ingredients.sort((a, b) => a.position - b.position).map((ingredient) => ({
            name: ingredient.name,
            amount: ingredient.amount ?? undefined,
            unit: ingredient.unit ?? undefined,
        })),
        steps: row.recipe_steps.sort((a, b) => a.position - b.position).map((step) => ({
            text: step.instruction,
            timerSeconds: step.timer_seconds,
            tip: step.tip ?? undefined,
            warning: step.warning ?? undefined,
            image: step.image_path
                ? client.storage.from(imageBucket).getPublicUrl(step.image_path).data.publicUrl
                : step.image_url ?? undefined,
        })),
    }
}

const pageSize = 200

export async function readRecipes(client: SupabaseClient, signal: AbortSignal): Promise<Recipe[]> {
    const result: Recipe[] = []
    for (let start = 0; ; start += pageSize) {
        const { data, error } = await client.from('recipes')
            .select(catalogColumns)
            .order('created_at', { ascending: false }).order('id')
            .range(start, start + pageSize - 1)
            .abortSignal(signal).returns<RecipeRow[]>()
        if (error) throw new Error('Не удалось загрузить каталог. Проверьте подключение к базе.')
        result.push(...data.map((row) => fromRow(client, row)))
        if (data.length < pageSize) return result
    }
}

export async function readRecipe(client: SupabaseClient, id: string, signal: AbortSignal): Promise<Recipe | null> {
    const { data, error } = await client.from('recipes')
        .select(catalogColumns)
        .eq('id', id)
        .abortSignal(signal)
        .maybeSingle<RecipeRow>()
    if (error) throw new Error('Не удалось загрузить рецепт.')
    return data ? fromRow(client, data) : null
}

export async function readRecipeIndex(client: SupabaseClient, signal: AbortSignal) {
    const result: { id: string }[] = []
    for (let start = 0; ; start += pageSize) {
        const { data, error } = await client.from('recipes')
            .select('id')
            .order('id')
            .range(start, start + pageSize - 1)
            .abortSignal(signal)
        if (error) throw new Error('Не удалось загрузить список опубликованных рецептов.')
        result.push(...data)
        if (data.length < pageSize) return result
    }
}

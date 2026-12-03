import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RecipesProvider } from '@/components/contexts/RecipesContext'
import RecipePage from '@/views/RecipePage'
import { publicRecipe } from '@/services/public-catalog'
import { recipePath, siteUrl } from '@/services/site'
import type { Recipe } from '@/types'

export const dynamic = 'force-dynamic'

interface RecipeRouteProps {
    params: Promise<{ id: string }>
}

function publicImage(value: string) {
    if (!value) return undefined
    try {
        const url = new URL(value, siteUrl)
        if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
    } catch {
        return undefined
    }
}

export async function generateMetadata({ params }: RecipeRouteProps): Promise<Metadata> {
    const { id } = await params
    const recipe = await publicRecipe(id)
    if (!recipe) return { title: 'Рецепт не найден', robots: { index: false } }
    const image = publicImage(recipe.image)
    const canonical = recipePath(recipe.id)
    return {
        title: recipe.title,
        description: recipe.description,
        alternates: { canonical },
        openGraph: {
            type: 'article',
            locale: 'ru_RU',
            siteName: 'Cookify',
            title: recipe.title,
            description: recipe.description,
            url: canonical,
            images: image ? [{ url: image, alt: recipe.title }] : undefined,
        },
        twitter: { card: image ? 'summary_large_image' : 'summary', images: image ? [image] : undefined },
    }
}

function RecipeStructuredData({ recipe }: { recipe: Recipe }) {
    const image = publicImage(recipe.image)
    if (!image || !recipe.steps?.length) return null

    const data = {
        '@context': 'https://schema.org',
        '@type': 'Recipe',
        url: new URL(recipePath(recipe.id), siteUrl).href,
        name: recipe.title,
        description: recipe.description,
        image: [image],
        totalTime: `PT${recipe.cookTime}M`,
        datePublished: recipe.createdAt,
        recipeIngredient: recipe.ingredients.map(({ name, amount, unit }) => [name, amount, unit].filter(Boolean).join(' ')),
        recipeInstructions: recipe.steps.map(({ text }) => ({ '@type': 'HowToStep', text })),
    }
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

export default async function RecipeRoute({ params }: RecipeRouteProps) {
    const { id } = await params
    const recipe = await publicRecipe(id)
    if (!recipe) notFound()

    return (
        <RecipesProvider initialRecipes={[recipe]}>
            <RecipeStructuredData recipe={recipe} />
            <RecipePage recipe={recipe} />
        </RecipesProvider>
    )
}

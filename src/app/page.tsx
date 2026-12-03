import type { Metadata } from 'next'
import CookifyApp from '@/components/Cookify'
import { RecipesProvider } from '@/components/contexts/RecipesContext'
import { publicRecipes } from '@/services/public-catalog'

export const dynamic = 'force-dynamic'

const title = 'Каталог домашних рецептов'
const description = 'Подберите рецепт Cookify по ингредиентам, времени приготовления, калорийности или кухне.'

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', locale: 'ru_RU', siteName: 'Cookify', title, description, url: '/' },
}

export default async function CatalogPage({ searchParams }: {
    searchParams: Promise<{ tab?: string | string[] }>
}) {
    const [recipes, { tab }] = await Promise.all([publicRecipes(), searchParams])
    const initialTab = tab === 'cooked' || tab === 'favorites' ? tab : 'recommendations'
    return (
        <RecipesProvider initialRecipes={recipes}>
            <CookifyApp key={initialTab} initialTab={initialTab} />
        </RecipesProvider>
    )
}

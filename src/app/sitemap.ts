import type { MetadataRoute } from 'next'
import { publicRecipeIndex } from '@/services/public-catalog'
import { recipePath, siteUrl } from '@/services/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const recipes = await publicRecipeIndex()
    return [
        { url: new URL('/', siteUrl).href },
        ...recipes.map(({ id }) => ({ url: new URL(recipePath(id), siteUrl).href })),
    ]
}

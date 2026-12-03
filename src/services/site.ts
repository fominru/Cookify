const productionUrl = 'https://cookify-project.netlify.app'

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || productionUrl)
export const recipePath = (id: string) => `/recipe/${encodeURIComponent(id)}`

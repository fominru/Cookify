import 'server-only'
import { cache } from 'react'
import { createClient } from '@supabase/supabase-js'
import { readRecipe, readRecipeIndex, readRecipes } from './recipe-data'

const publicDatabase = cache(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
    if (!url || !key) throw new Error('Подключение к Supabase не настроено.')

    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (input, options) => fetch(input, { ...options, cache: 'no-store' }) },
    })
})

export const publicRecipes = cache(() => readRecipes(publicDatabase(), AbortSignal.timeout(10000)))
export const publicRecipe = cache((id: string) => readRecipe(publicDatabase(), id, AbortSignal.timeout(10000)))
export const publicRecipeIndex = () => readRecipeIndex(publicDatabase(), AbortSignal.timeout(10000))

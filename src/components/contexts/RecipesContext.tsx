'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { listRecipes } from '@/services/api'
import type { Recipe } from '@/types'

const emptyCatalog: Recipe[] = []

interface Catalog {
    recipes: Recipe[]
    loading: boolean
    error: string | null
    reload: () => void
}

const RecipesContext = createContext<Catalog | null>(null)

export function RecipesProvider({ children, initialRecipes }: {
    children: ReactNode
    initialRecipes?: Recipe[]
}) {
    const [version, setVersion] = useState(0)
    const [catalog, setCatalog] = useState<{
        version: number
        recipes: Recipe[]
        error: string | null
    }>({ version: -1, recipes: emptyCatalog, error: null })

    const reload = useCallback(() => setVersion((previous) => previous + 1), [])
    const useInitial = version === 0 && initialRecipes !== undefined

    useEffect(() => {
        if (useInitial) return
        const request = new AbortController()
        listRecipes(request.signal).then(
            (recipes) => {
                if (!request.signal.aborted) setCatalog({ version, recipes, error: null })
            },
            (error: Error) => {
                if (!request.signal.aborted) {
                    setCatalog((previous) => ({ ...previous, version, error: error.message }))
                }
            },
        )
        return () => request.abort()
    }, [version, useInitial])

    return (
        <RecipesContext.Provider value={{
            recipes: useInitial ? initialRecipes : catalog.recipes,
            loading: !useInitial && version !== catalog.version,
            error: version === catalog.version ? catalog.error : null,
            reload,
        }}>
            {children}
        </RecipesContext.Provider>
    )
}

export function useRecipes() {
    const context = useContext(RecipesContext)
    if (!context) throw new Error('useRecipes must be used inside <RecipesProvider>')
    return context
}

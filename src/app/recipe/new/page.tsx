import type { Metadata } from 'next'
import ProtectedRoute from '@/components/ProtectedRoute'
import { RecipesProvider } from '@/components/contexts/RecipesContext'
import UploadRecipePage from '@/views/UploadRecipePage'

export const metadata: Metadata = { title: 'Загрузить рецепт', robots: { index: false, follow: false } }

export default async function UploadRoute({ searchParams }: {
    searchParams: Promise<{ tab?: string | string[]; draft?: string | string[] }>
}) {
    const { tab, draft } = await searchParams
    return (
        <ProtectedRoute>
            <RecipesProvider>
                <UploadRecipePage showDrafts={tab === 'drafts'} editId={typeof draft === 'string' ? draft : undefined} />
            </RecipesProvider>
        </ProtectedRoute>
    )
}

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProtectedRoute from '@/components/ProtectedRoute'
import { publicRecipe } from '@/services/public-catalog'
import CookingModePage from '@/views/CookingModePage'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Режим готовки', robots: { index: false, follow: false } }

export default async function CookingRoute({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const recipe = await publicRecipe(id)
    if (!recipe) notFound()
    return <ProtectedRoute><CookingModePage recipe={recipe} /></ProtectedRoute>
}

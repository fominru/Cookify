import type { Metadata } from 'next'
import ProtectedRoute from '@/components/ProtectedRoute'
import ProfilePage from '@/views/ProfilePage'

export const metadata: Metadata = { title: 'Мой профиль' }

export default function ProfileRoute() {
    return <ProtectedRoute><ProfilePage /></ProtectedRoute>
}

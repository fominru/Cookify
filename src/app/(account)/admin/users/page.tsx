import type { Metadata } from 'next'
import AdminPage from '@/views/AdminPage'

export const metadata: Metadata = { title: 'Пользователи в админке' }

export default function AdminUsersRoute() {
    return <AdminPage section="users" />
}

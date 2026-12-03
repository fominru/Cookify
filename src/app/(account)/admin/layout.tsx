import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Админка' }

export default function AdminLayout({ children }: { children: ReactNode }) {
    return <ProtectedRoute>{children}</ProtectedRoute>
}

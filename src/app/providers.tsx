'use client'

import type { ReactNode } from 'react'
import { AuthProvider } from '@/components/contexts/AuthContext'
import { FavoritesProvider } from '@/components/contexts/FavoritesContext'

export default function AppProviders({ children }: { children: ReactNode }) {
    return <AuthProvider><FavoritesProvider>{children}</FavoritesProvider></AuthProvider>
}

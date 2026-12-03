'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/components/contexts/AuthContext'

/**
 * Гейт для приватных роутов.
 * Пока сессия восстанавливается — ничего не рендерит (не мигает логином).
 * Если не залогинен — перебрасывает на /login?next=<откуда пришёл>,
 * чтобы после авторизации вернуть юзера ровно туда, куда он шёл.
 */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
    const { isAuthenticated, isReady } = useAuth()
    const pathname = usePathname()
    const { replace } = useRouter()

    useEffect(() => {
        if (isReady && !isAuthenticated) {
            const next = encodeURIComponent(pathname + window.location.search)
            replace(`/login?next=${next}`)
        }
    }, [isAuthenticated, isReady, pathname, replace])

    return isReady && isAuthenticated ? <>{children}</> : null
}

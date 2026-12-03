import { useEffect, useState } from 'react'
import { supabase } from '@/services/supabase'

type Access = 'checking' | 'denied' | 'granted' | 'setup-required' | 'error'

export function useAdminAccess(userId?: string) {
    const [attempt, setAttempt] = useState(0)
    const [result, setResult] = useState<{ userId: string; attempt: number; access: Access } | null>(null)

    useEffect(() => {
        if (!userId || !supabase) return
        const request = new AbortController()
        supabase.rpc('is_cookify_admin').abortSignal(request.signal).then(
            ({ data, error }) => {
                if (request.signal.aborted) return
                const access = error
                    ? error.code === 'PGRST202' || error.code === '42883' ? 'setup-required' : 'error'
                    : data === true ? 'granted' : 'denied'
                setResult({ userId, attempt, access })
            },
            () => {
                if (!request.signal.aborted) setResult({ userId, attempt, access: 'error' })
            },
        )
        return () => request.abort()
    }, [userId, attempt])

    let access: Access = 'denied'
    if (userId && supabase) {
        access = result?.userId === userId && result.attempt === attempt ? result.access : 'checking'
    }
    return { access, retry: () => setAttempt((previous) => previous + 1) }
}

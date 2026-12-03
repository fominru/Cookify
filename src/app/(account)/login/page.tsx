import type { Metadata } from 'next'
import LoginPage from '@/views/LoginPage'

export const metadata: Metadata = { title: 'Вход' }

export default async function LoginRoute({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
    const { next } = await searchParams
    return <LoginPage destination={typeof next === 'string' ? next : undefined} />
}

import type { Metadata } from 'next'
import RegisterPage from '@/views/RegisterPage'

export const metadata: Metadata = { title: 'Регистрация' }

export default async function RegisterRoute({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
    const { next } = await searchParams
    return <RegisterPage destination={typeof next === 'string' ? next : undefined} />
}

'use client'

import Link from 'next/link'
import Header from '@/components/layout/Header'
import '@/styles/recipe.css'

export default function AppError({ reset }: { reset: () => void }) {
    return (
        <>
            <Header />
            <main className="rp">
                <div className="rp__container rp__notfound">
                    <h1>Не удалось загрузить страницу</h1>
                    <button type="button" className="rp__cta" onClick={reset}>Повторить</button>
                    <Link href="/">На главную</Link>
                </div>
            </main>
        </>
    )
}

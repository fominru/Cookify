import Link from 'next/link'
import Header from '@/components/layout/Header'
import '@/styles/recipe.css'

export default function NotFound() {
    return (
        <>
            <Header />
            <main className="rp">
                <div className="rp__container rp__notfound">
                    <h1>Страница не найдена</h1>
                    <Link href="/" className="rp__cta">В каталог рецептов</Link>
                </div>
            </main>
        </>
    )
}

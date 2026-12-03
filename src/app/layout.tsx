import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { siteUrl } from '@/services/site'
import AppProviders from './providers'
import '@/index.css'

export const metadata: Metadata = {
    metadataBase: siteUrl,
    title: { default: 'Cookify', template: '%s — Cookify' },
    description: 'Каталог домашних рецептов с ингредиентами, временем приготовления и пошаговыми инструкциями.',
    applicationName: 'Cookify',
    icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="ru" data-scroll-behavior="smooth">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&display=swap" />
            </head>
            <body><AppProviders>{children}</AppProviders></body>
        </html>
    )
}

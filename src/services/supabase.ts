import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()

export const resetPasswordPath = '/reset-password'
// Supabase clears the fragment during initialization. Keep the recovery token only in memory.
function readRecoveryToken() {
    if (typeof window === 'undefined' || window.location.pathname !== resetPasswordPath) return null
    const params = new URLSearchParams(window.location.hash.slice(1))
    return params.get('type') === 'recovery' ? params.get('access_token') : null
}

let recoveryToken = readRecoveryToken()

export const supabase = typeof window !== 'undefined' && url && key ? createClient(url, key) : null

export async function hasPasswordRecoverySession() {
    if (!supabase || !recoveryToken) return false
    const { error } = await supabase.auth.initialize()
    if (error) return false
    const { data } = await supabase.auth.getSession()
    return Boolean(recoveryToken && data.session?.access_token === recoveryToken)
}

export function finishPasswordRecovery() {
    recoveryToken = null
}

export function database() {
    if (!supabase) {
        throw new Error('Подключение к Supabase не настроено. Проверьте .env по инструкции проекта.')
    }
    return supabase
}

export function rasterImage(source: string) {
    const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(source)
    if (!match) throw new Error('Выберите изображение в формате PNG, JPEG, WebP или GIF.')

    const bytes = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0))
    return new Blob([bytes], { type: match[1] })
}

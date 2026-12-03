import type { NextConfig } from 'next'

const config: NextConfig = {
    agentRules: false,
    experimental: { agentUpgrade: false },
    env: {
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
    },
}

export default config

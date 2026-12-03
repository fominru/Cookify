import type { BaseRecord, DataProvider, HttpError, UpdateParams } from '@refinedev/core'
import { dataProvider } from '@refinedev/supabase'
import { database } from './supabase'

export const adminRecipes = 'admin_recipes'
export const adminUsers = 'admin_users'

export interface AdminRecipe {
    id: string
    title: string
    author_id: string | null
    created_at: string
    is_published: boolean
}

export interface AdminUser {
    id: string
    email: string | null
    created_at: string
    email_confirmed_at: string | null
    is_admin: boolean
}

export function createAdminDataProvider(): DataProvider {
    const client = database()
    return {
        ...dataProvider(client),
        update: async <TData extends BaseRecord, TVariables>({ resource, id, variables }: UpdateParams<TVariables>) => {
            if (resource !== adminRecipes || !variables || typeof variables !== 'object'
                || !('is_published' in variables) || typeof variables.is_published !== 'boolean') {
                throw { message: 'Это действие недоступно.', statusCode: 400 } satisfies HttpError
            }

            const { data, error } = await client.rpc('set_recipe_publication', {
                recipe_id: String(id),
                published: variables.is_published,
            }).single()
            if (error) {
                if (error.code === '42501') {
                    throw { message: 'У вас больше нет доступа к этому действию.', statusCode: 403 } satisfies HttpError
                }
                if (error.code === 'P0002') {
                    throw { message: 'Рецепт больше не существует.', statusCode: 404 } satisfies HttpError
                }
                throw { message: 'Не удалось изменить статус рецепта. Попробуйте ещё раз.', statusCode: 500 } satisfies HttpError
            }
            return { data: data as TData }
        },
    }
}

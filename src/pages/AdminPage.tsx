import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Refine, useTable, useUpdate, type CrudFilters, type HttpError } from '@refinedev/core'
import { BookOpen, ChevronLeft, ChevronRight, Search, Users } from 'lucide-react'
import Header from '@/components/layout/Header'
import { useAuth } from '@/components/contexts/AuthContext'
import { useRecipes } from '@/components/contexts/RecipesContext'
import { useAdminAccess } from '@/components/hooks/useAdminAccess'
import { adminRecipes, adminUsers, createAdminDataProvider, type AdminRecipe, type AdminUser } from '@/services/admin'
import '@/styles/admin.css'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' })
const tableOptions = {
    pagination: { pageSize: 15 },
    sorters: { initial: [{ field: 'created_at', order: 'desc' as const }, { field: 'id', order: 'asc' as const }] },
    syncWithLocation: false,
}

export default function AdminPage() {
    const { user } = useAuth()
    const { access, retry } = useAdminAccess(user?.id)

    useEffect(() => {
        const previous = document.title
        document.title = 'Админка Cookify'
        return () => { document.title = previous }
    }, [])

    return (
        <>
            <Header />
            <main className="admin-shell">
                <h1>Админка Cookify</h1>
                {access === 'granted' ? <AdminWorkspace /> : (
                    <section className="admin-panel admin-message">
                        {access === 'checking' && <p role="status">Проверяем права доступа…</p>}
                        {access === 'denied' && (
                            <>
                                <h2>Доступ ограничен</h2>
                                <p>Этот раздел доступен администраторам Cookify.</p>
                                <Link to="/profile" className="admin-button">К профилю</Link>
                            </>
                        )}
                        {access === 'setup-required' && (
                            <p role="alert">Для доступа к админке примените миграцию 20261115000400_admin.sql в Supabase.</p>
                        )}
                        {access === 'error' && (
                            <>
                                <p role="alert">Не удалось проверить права доступа.</p>
                                <button type="button" className="admin-button" onClick={retry}>Повторить</button>
                            </>
                        )}
                    </section>
                )}
            </main>
        </>
    )
}

function AdminWorkspace() {
    const [provider] = useState(createAdminDataProvider)

    return (
        <Refine
            dataProvider={provider}
            resources={[
                { name: adminRecipes, list: '/admin' },
                { name: adminUsers, list: '/admin/users' },
            ]}
            options={{ disableTelemetry: true }}
        >
            <nav className="admin-nav" aria-label="Разделы админки">
                <NavLink to="/admin" end><BookOpen size={18} aria-hidden="true" /> Рецепты</NavLink>
                <NavLink to="/admin/users"><Users size={18} aria-hidden="true" /> Пользователи</NavLink>
            </nav>
            <Routes>
                <Route index element={<RecipeModeration />} />
                <Route path="users" element={<UserDirectory />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
        </Refine>
    )
}

function AdminSearch({ label, onSearch, children }: {
    label: string
    onSearch: (term: string) => void
    children?: ReactNode
}) {
    const [value, setValue] = useState('')

    function submit(event: FormEvent) {
        event.preventDefault()
        onSearch(value.trim())
    }

    return (
        <form className="admin-toolbar" onSubmit={submit} role="search">
            <input type="search" className="admin-field" aria-label={label} placeholder={label}
                value={value} onChange={(event) => setValue(event.target.value)} />
            <button type="submit" className="admin-button admin-button--primary">
                <Search size={16} aria-hidden="true" /> Найти
            </button>
            {children}
        </form>
    )
}

function AdminPagination({ page, pageCount, total, onPageChange }: {
    page: number
    pageCount: number
    total: number
    onPageChange: (page: number) => void
}) {
    const lastPage = Math.max(pageCount, 1)
    return (
        <footer className="admin-pagination">
            <span>Всего {total.toLocaleString('ru-RU')}</span>
            <nav aria-label="Страницы результатов">
                <button type="button" className="admin-button" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
                    <ChevronLeft size={16} aria-hidden="true" /> Назад
                </button>
                <span aria-live="polite">{page} из {lastPage}</span>
                <button type="button" className="admin-button" onClick={() => onPageChange(page + 1)} disabled={page >= lastPage}>
                    Далее <ChevronRight size={16} aria-hidden="true" />
                </button>
            </nav>
        </footer>
    )
}

function TableState({ loading, error, empty, retry }: {
    loading: boolean
    error: boolean
    empty: boolean
    retry: () => void
}) {
    if (loading) return <p className="admin-message" role="status">Загружаем данные…</p>
    if (error) return (
        <div className="admin-message" role="alert">
            <p>Не удалось загрузить данные.</p>
            <button type="button" className="admin-button" onClick={retry}>Повторить</button>
        </div>
    )
    return empty ? <p className="admin-message" role="status">Ничего не найдено.</p> : null
}

function RecipeModeration() {
    const { reload } = useRecipes()
    const [term, setTerm] = useState('')
    const [status, setStatus] = useState('all')
    const [notice, setNotice] = useState('')
    const [actionError, setActionError] = useState('')
    const { tableQuery, currentPage, setCurrentPage, pageCount, setFilters } = useTable<AdminRecipe>({
        ...tableOptions,
        resource: adminRecipes,
    })
    const { mutate, mutation: { isPending } } = useUpdate<AdminRecipe, HttpError, { is_published: boolean }>()
    const records = tableQuery.data?.data ?? []
    const hasRecords = !tableQuery.isError && records.length > 0

    function applyFilters(nextTerm: string, nextStatus: string) {
        const filters: CrudFilters = []
        if (nextTerm) filters.push({ field: 'title', operator: 'contains', value: nextTerm })
        if (nextStatus !== 'all') filters.push({ field: 'is_published', operator: 'eq', value: nextStatus === 'published' })
        setTerm(nextTerm)
        setStatus(nextStatus)
        setFilters(filters, 'replace')
        setCurrentPage(1)
    }

    function togglePublication(recipe: AdminRecipe) {
        setNotice('')
        setActionError('')
        mutate({
            resource: adminRecipes,
            id: recipe.id,
            values: { is_published: !recipe.is_published },
            invalidates: ['list'],
        }, {
            onSuccess: () => {
                if (status !== 'all' && records.length === 1 && currentPage > 1) {
                    setCurrentPage((page) => page === currentPage ? page - 1 : page)
                }
                reload()
                setNotice(recipe.is_published ? `«${recipe.title}» снят с публикации.` : `«${recipe.title}» опубликован.`)
            },
            onError: (error) => setActionError(error.message),
        })
    }

    return (
        <section className="admin-panel" aria-labelledby="admin-recipes-heading">
            <h2 id="admin-recipes-heading">Рецепты</h2>
            <AdminSearch label="Поиск по названию" onSearch={(nextTerm) => applyFilters(nextTerm, status)}>
                <select className="admin-field admin-status-filter" aria-label="Статус публикации" value={status}
                    onChange={(event) => applyFilters(term, event.target.value)}>
                    <option value="all">Все статусы</option>
                    <option value="published">Опубликованные</option>
                    <option value="hidden">Снятые с публикации</option>
                </select>
            </AdminSearch>
            {notice && <p className="admin-feedback" role="status">{notice}</p>}
            {actionError && <p className="admin-feedback admin-feedback--error" role="alert">{actionError}</p>}
            <TableState loading={tableQuery.isPending} error={tableQuery.isError} empty={!hasRecords}
                retry={() => { void tableQuery.refetch() }} />
            {hasRecords && (
                <div className="admin-table-wrap">
                    <table className="admin-table" aria-labelledby="admin-recipes-heading">
                        <thead>
                            <tr><th scope="col">Название</th><th scope="col">Источник</th><th scope="col">Добавлен</th>
                                <th scope="col">Статус</th><th scope="col">Действие</th></tr>
                        </thead>
                        <tbody>
                            {records.map((recipe) => (
                                <tr key={recipe.id}>
                                    <th scope="row">
                                        {recipe.is_published
                                            ? <Link to={`/recipe/${encodeURIComponent(recipe.id)}`}>{recipe.title}</Link>
                                            : recipe.title}
                                    </th>
                                    <td>{recipe.author_id ? 'Пользователь' : 'Каталог Cookify'}</td>
                                    <td>{dateFormat.format(new Date(recipe.created_at))}</td>
                                    <td><span className={`admin-badge ${recipe.is_published ? 'admin-badge--active' : ''}`}>
                                        {recipe.is_published ? 'Опубликован' : 'Снят с публикации'}
                                    </span></td>
                                    <td>
                                        <button type="button" className="admin-button" disabled={isPending}
                                            aria-label={`${recipe.is_published ? 'Снять с публикации' : 'Опубликовать'} «${recipe.title}»`}
                                            onClick={() => togglePublication(recipe)}>
                                            {recipe.is_published ? 'Снять с публикации' : 'Опубликовать'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {tableQuery.data && !tableQuery.isError && (
                <AdminPagination page={currentPage} pageCount={pageCount} total={tableQuery.data.total} onPageChange={setCurrentPage} />
            )}
        </section>
    )
}

function UserDirectory() {
    const { tableQuery, currentPage, setCurrentPage, pageCount, setFilters } = useTable<AdminUser>({
        ...tableOptions,
        resource: adminUsers,
    })
    const records = tableQuery.data?.data ?? []
    const hasRecords = !tableQuery.isError && records.length > 0

    function search(term: string) {
        setFilters(term ? [{ field: 'email', operator: 'contains', value: term }] : [], 'replace')
        setCurrentPage(1)
    }

    return (
        <section className="admin-panel" aria-labelledby="admin-users-heading">
            <h2 id="admin-users-heading">Пользователи</h2>
            <AdminSearch label="Поиск по email" onSearch={search} />
            <TableState loading={tableQuery.isPending} error={tableQuery.isError} empty={!hasRecords}
                retry={() => { void tableQuery.refetch() }} />
            {hasRecords && (
                <div className="admin-table-wrap">
                    <table className="admin-table" aria-labelledby="admin-users-heading">
                        <thead>
                            <tr><th scope="col">Email</th><th scope="col">Регистрация</th>
                                <th scope="col">Подтверждение email</th><th scope="col">Роль</th></tr>
                        </thead>
                        <tbody>
                            {records.map((user) => (
                                <tr key={user.id}>
                                    <th scope="row">{user.email ?? 'Без email'}</th>
                                    <td>{dateFormat.format(new Date(user.created_at))}</td>
                                    <td><span className={`admin-badge ${user.email_confirmed_at ? 'admin-badge--active' : ''}`}>
                                        {user.email_confirmed_at ? 'Подтверждён' : 'Не подтверждён'}
                                    </span></td>
                                    <td>{user.is_admin ? 'Администратор' : 'Пользователь'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {tableQuery.data && !tableQuery.isError && (
                <AdminPagination page={currentPage} pageCount={pageCount} total={tableQuery.data.total} onPageChange={setCurrentPage} />
            )}
        </section>
    )
}

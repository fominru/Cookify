import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthCard, PasswordField } from '@/components/auth/AuthComponents'
import { AuthError, authApi, validators } from '@/services/auth'
import { hasPasswordRecoverySession, resetPasswordPath } from '@/services/supabase'
import '@/styles/auth.css'

const loginLink = <Link to="/login" className="auth-link auth-link--bold">Вернуться ко входу</Link>

export function ForgotPasswordPage() {
    const { state } = useLocation()
    const [email, setEmail] = useState(typeof state?.email === 'string' ? state.email : '')
    const [emailError, setEmailError] = useState<string | null>(null)
    const [requestError, setRequestError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const [sent, setSent] = useState(false)

    useEffect(() => {
        const previous = document.title
        document.title = 'Восстановление пароля — Cookify'
        return () => { document.title = previous }
    }, [])

    async function requestLink(event: FormEvent) {
        event.preventDefault()
        if (submitting) return
        const invalidEmail = validators.email(email)
        setEmailError(invalidEmail)
        setRequestError(null)
        if (invalidEmail) return

        setSubmitting(true)
        try {
            await authApi.requestPasswordReset(email)
            setSent(true)
        } catch (error) {
            setRequestError(error instanceof Error ? error.message : 'Не удалось отправить ссылку. Попробуйте ещё раз.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AuthCard
            title={sent ? 'Проверьте почту' : 'Восстановление пароля'}
            subtitle={!sent && 'Введите email, указанный при регистрации.'}
            footer={loginLink}
        >
            {sent ? (
                <div className="auth-form">
                    <p className="auth-footer-text" role="status">
                        Если аккаунт привязан к этому адресу, на него придёт ссылка для смены пароля.
                    </p>
                    <button type="button" className="auth-link auth-link--bold" onClick={() => setSent(false)}>
                        Запросить ссылку снова
                    </button>
                </div>
            ) : (
                <form className="auth-form" onSubmit={requestLink} noValidate>
                    <div className="auth-field">
                        <input
                            type="email"
                            autoComplete="email"
                            placeholder="Email"
                            aria-label="Email"
                            aria-invalid={Boolean(emailError)}
                            className={`auth-input ${emailError ? 'auth-input--error' : ''}`}
                            value={email}
                            onChange={(event) => {
                                setEmail(event.target.value)
                                setEmailError(null)
                            }}
                            disabled={submitting}
                            autoFocus
                        />
                        {emailError && <p className="auth-field__error" role="alert">{emailError}</p>}
                    </div>
                    {requestError && <p className="auth-general-error" role="alert">{requestError}</p>}
                    <button type="submit" className="auth-btn-primary" disabled={submitting}>
                        {submitting ? 'Отправляем…' : 'Отправить ссылку'}
                    </button>
                </form>
            )}
        </AuthCard>
    )
}

export function ResetPasswordPage() {
    const navigate = useNavigate()
    const [stage, setStage] = useState<'checking' | 'invalid' | 'ready' | 'done'>('checking')
    const [password, setPassword] = useState('')
    const [confirmation, setConfirmation] = useState('')
    const [passwordError, setPasswordError] = useState<string | null>(null)
    const [confirmationError, setConfirmationError] = useState<string | null>(null)
    const [requestError, setRequestError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        const previous = document.title
        document.title = 'Новый пароль — Cookify'
        return () => { document.title = previous }
    }, [])

    useEffect(() => {
        let active = true
        const showStage = (valid: boolean) => {
            if (!active) return
            setStage(valid ? 'ready' : 'invalid')
            if (window.location.hash || window.location.search) {
                navigate(resetPasswordPath, { replace: true })
            }
        }
        void hasPasswordRecoverySession().then(showStage, () => showStage(false))
        return () => { active = false }
    }, [navigate])

    async function savePassword(event: FormEvent) {
        event.preventDefault()
        if (stage !== 'ready' || submitting) return
        const invalidPassword = validators.password(password)
        const invalidConfirmation = validators.confirmPassword(confirmation, password)
        setPasswordError(invalidPassword)
        setConfirmationError(invalidConfirmation)
        setRequestError(null)
        if (invalidPassword || invalidConfirmation) return

        setSubmitting(true)
        try {
            const updated = await authApi.resetPassword(password)
            setStage(updated ? 'done' : 'invalid')
            setPassword('')
            setConfirmation('')
        } catch (error) {
            if (error instanceof AuthError && error.field === 'password') setPasswordError(error.message)
            else setRequestError(error instanceof Error ? error.message : 'Не удалось сохранить пароль. Попробуйте ещё раз.')
        } finally {
            setSubmitting(false)
        }
    }

    if (stage === 'checking') {
        return <AuthCard title="Восстановление пароля"><p role="status">Проверяем ссылку…</p></AuthCard>
    }
    if (stage === 'invalid') {
        return (
            <AuthCard title="Ссылка недействительна" footer={loginLink}>
                <Link to="/forgot-password" className="auth-link auth-link--bold">Запросить новую ссылку</Link>
            </AuthCard>
        )
    }
    if (stage === 'done') {
        return (
            <AuthCard title="Пароль обновлён">
                <Link to="/" className="auth-link auth-link--bold">Перейти на главную</Link>
            </AuthCard>
        )
    }

    return (
        <AuthCard title="Задайте новый пароль" subtitle="Минимум 8 символов, включая буквы и цифры.">
            <form className="auth-form" onSubmit={savePassword} noValidate>
                <PasswordField
                    label="Новый пароль"
                    placeholder="Новый пароль"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => {
                        setPassword(event.target.value)
                        setPasswordError(null)
                    }}
                    error={passwordError}
                    disabled={submitting}
                    autoFocus
                />
                <PasswordField
                    label="Повторите новый пароль"
                    placeholder="Повторите новый пароль"
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(event) => {
                        setConfirmation(event.target.value)
                        setConfirmationError(null)
                    }}
                    error={confirmationError}
                    disabled={submitting}
                />
                {requestError && <p className="auth-general-error" role="alert">{requestError}</p>}
                <button type="submit" className="auth-btn-primary" disabled={submitting}>
                    {submitting ? 'Сохраняем…' : 'Сохранить пароль'}
                </button>
            </form>
        </AuthCard>
    )
}

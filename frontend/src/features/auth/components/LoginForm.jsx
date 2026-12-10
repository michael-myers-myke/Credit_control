import { useState } from 'react'
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    AlertCircle
} from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'
import { Button, Input } from '../../../components/ui'

export const LoginForm = () => {

    const { login } = useAuth()

    const [credentials, setCredentials] = useState({
        email: '',
        password: ''
    })

    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleChange = (event) => {
        const { name, value } = event.target

        setCredentials(previous => ({
            ...previous,
            [name]: value
        }))

        setError('')
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        if (loading) return

        setError('')
        setLoading(true)

        try {

            await login({
                email: credentials.email.trim(),
                password: credentials.password
            })

        } catch (error) {

            setError(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                'No fue posible iniciar sesión. Inténtalo nuevamente.'
            )

        } finally {
            setLoading(false)
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5"
        >

            <Input
                label="Correo electrónico"
                name="email"
                type="email"
                icon={Mail}
                placeholder="usuario@correo.com"
                value={credentials.email}
                onChange={handleChange}
                autoComplete="username"
                disabled={loading}
                required
            />

            <div className="relative">

                <Input
                    label="Contraseña"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    icon={Lock}
                    placeholder="Ingresa tu contraseña"
                    value={credentials.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    className="pr-12"
                    disabled={loading}
                    required
                />

                <button
                    type="button"
                    onClick={() => setShowPassword(previous => !previous)}
                    aria-label={
                        showPassword
                            ? 'Ocultar contraseña'
                            : 'Mostrar contraseña'
                    }
                    className="
            absolute right-3 bottom-0
            h-11 flex items-center
            text-muted hover:text-primary
          "
                >
                    {showPassword
                        ? <EyeOff size={18} />
                        : <Eye size={18} />
                    }
                </button>

            </div>

            {error && (
                <div
                    role="alert"
                    className="
            flex items-start gap-3
            bg-red-50 border border-red-200
            text-danger text-sm
            rounded-control p-3
          "
                >
                    <AlertCircle size={18} className="shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            <Button
                type="submit"
                loading={loading}
                className="w-full min-h-12"
            >
                {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </Button>

        </form>
    )
}
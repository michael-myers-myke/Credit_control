import { jwtDecode } from 'jwt-decode'

const STORAGE_KEY = 'credit_control_session'


// Guardar una nueva sesión.
export const saveSession = session => {

    const nuevaSesion = {
        ...session,
        sessionId: crypto.randomUUID()
    }

    sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(nuevaSesion)
    )

}


// Obtener la sesión actual.
export const getSession = () => {

    try {

        const session =
            sessionStorage.getItem(STORAGE_KEY)

        return session
            ? JSON.parse(session)
            : null

    } catch {

        return null

    }

}


// Obtener token.
export const getToken = () => {

    return getSession()?.token ?? null

}


// Obtener identificador de sesión.
export const getSessionId = () => {

    return getSession()?.sessionId ?? null

}


// Eliminar sesión.
export const clearSession = () => {

    sessionStorage.removeItem(STORAGE_KEY)

}


// Verificar expiración del token.
export const isTokenValid = token => {

    if (!token) return false

    try {

        const decoded = jwtDecode(token)

        return (
            typeof decoded.exp === 'number' &&
            decoded.exp * 1000 > Date.now()
        )

    } catch {

        return false

    }

}
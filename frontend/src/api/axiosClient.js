import axios from 'axios'
import { jwtDecode } from 'jwt-decode'

import {
    getToken,
    getSession,
    getSessionId,
    clearSession,
    isTokenValid
} from '../utils/authStorage'


export const axiosClient = axios.create({

    baseURL: import.meta.env.VITE_API_URL,

    timeout: 10000,

    headers: {
        'Content-Type': 'application/json'
    }

})


// Validar identidad de una operación protegida.
export const validarIdentidadSolicitud = (
    usuarioEsperadoId
) => {

    const session = getSession()
    const token = session?.token

    if (
        !Number.isInteger(usuarioEsperadoId) ||
        usuarioEsperadoId <= 0 ||
        usuarioEsperadoId > 2147483647 ||
        !isTokenValid(token) ||
        session?.usuario?.id !== usuarioEsperadoId
    ) {

        throw new Error(
            'La sesión actual no corresponde al propietario de la operación.'
        )

    }

    const payload = jwtDecode(token)

    if (payload.id !== usuarioEsperadoId) {

        throw new Error(
            'La identidad del token no coincide con la operación.'
        )

    }

    return token

}


// Capturar la identidad completa de la sesión.
export const capturarSesionSolicitud = usuarioId => {

    const token =
        validarIdentidadSolicitud(usuarioId)

    const sessionId = getSessionId()

    if (
        typeof sessionId !== 'string' ||
        sessionId.length === 0
    ) {

        throw new Error(
            'Debes cerrar sesión e iniciar nuevamente.'
        )

    }

    return Object.freeze({
        usuarioId,
        token,
        sessionId
    })

}


// Comprobar que la sesión original continúa activa.
export const validarSesionSolicitud = sesion => {

    if (!sesion) {

        throw new Error(
            'No existe una sesión de referencia.'
        )

    }

    const actual =
        capturarSesionSolicitud(sesion.usuarioId)

    if (
        actual.token !== sesion.token ||
        actual.sessionId !== sesion.sessionId
    ) {

        throw new Error(
            'La sesión cambió durante la operación.'
        )

    }

    return actual

}


// Interceptor de peticiones.
axiosClient.interceptors.request.use(

    config => {

        const isLogin =
            config.url === '/auth/login'

        if (isLogin) return config

        const token =
            config.usuarioEsperadoId !== undefined

                ? validarIdentidadSolicitud(
                    config.usuarioEsperadoId
                )

                : getToken()

        const sessionId = getSessionId()


        // Validar el token original.
        if (
            config.tokenEsperado !== undefined &&
            (
                !isTokenValid(token) ||
                token !== config.tokenEsperado
            )
        ) {

            throw new Error(
                'La sesión cambió antes de enviar la solicitud.'
            )

        }


        // Validar el identificador de sesión original.
        if (
            config.sessionIdEsperado !== undefined &&
            (
                !sessionId ||
                sessionId !== config.sessionIdEsperado
            )
        ) {

            throw new Error(
                'La sesión original ya no está activa.'
            )

        }


        if (isTokenValid(token)) {

            config.headers.Authorization =
                `Bearer ${token}`

            config.tokenSolicitud = token

            config.sessionIdSolicitud = sessionId

        }

        return config

    },

    error => Promise.reject(error)

)


// Interceptor de respuestas.
axiosClient.interceptors.response.use(

    response => response,

    error => {

        const isLogin =
            error.config?.url === '/auth/login'

        const tokenSolicitud =
            error.config?.tokenSolicitud

        const sessionIdSolicitud =
            error.config?.sessionIdSolicitud

        const tokenActual = getToken()

        const sessionIdActual = getSessionId()


        // Una respuesta antigua no debe cerrar
        // una sesión diferente.
        if (
            error.response?.status === 401 &&
            !isLogin &&
            tokenSolicitud &&
            sessionIdSolicitud &&
            tokenSolicitud === tokenActual &&
            sessionIdSolicitud === sessionIdActual
        ) {

            clearSession()

            window.dispatchEvent(
                new Event('auth:unauthorized')
            )

        }

        return Promise.reject(error)

    }

)
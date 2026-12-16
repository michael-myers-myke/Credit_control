
import axios from 'axios'
import { jwtDecode } from 'jwt-decode'

import {
    getToken,
    getSession,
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


// Validar identidad de una operación protegida
export const validarIdentidadSolicitud = (
    usuarioEsperadoId
) => {

    const session = getSession()

    const token = session?.token

    if (
        !Number.isInteger(usuarioEsperadoId) ||
        usuarioEsperadoId <= 0 ||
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


// Interceptor de peticiones
axiosClient.interceptors.request.use(

    config => {

        const isLogin = config.url === '/auth/login'

        if (isLogin) return config

        const token =
            config.usuarioEsperadoId !== undefined

                ? validarIdentidadSolicitud(
                    config.usuarioEsperadoId
                )

                : getToken()


        if (isTokenValid(token)) {

            config.headers.Authorization =
                `Bearer ${token}`

            // Identificar la sesión que realizó la solicitud
            config.tokenSolicitud = token

        }

        return config

    },

    error => Promise.reject(error)

)


// Interceptor de respuestas
axiosClient.interceptors.response.use(

    response => response,

    error => {

        const isLogin =
            error.config?.url === '/auth/login'

        const tokenSolicitud =
            error.config?.tokenSolicitud

        const tokenActual = getToken()


        // Una respuesta antigua no debe cerrar
        // una sesión diferente.
        if (
            error.response?.status === 401 &&
            !isLogin &&
            tokenSolicitud &&
            tokenSolicitud === tokenActual
        ) {

            clearSession()

            window.dispatchEvent(
                new Event('auth:unauthorized')
            )

        }

        return Promise.reject(error)

    }

)

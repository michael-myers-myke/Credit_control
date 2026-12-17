import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from 'vitest'


// Simular el almacenamiento de autenticación.
vi.mock('../../utils/authStorage', () => ({

    getToken: vi.fn(),

    getSession: vi.fn(),

    getSessionId: vi.fn(),

    clearSession: vi.fn(),

    isTokenValid: vi.fn()

}))


// Simular la lectura del contenido del JWT.
vi.mock('jwt-decode', () => ({

    jwtDecode: vi.fn()

}))


import { jwtDecode } from 'jwt-decode'


import {

    getToken,

    getSession,

    getSessionId,

    clearSession,

    isTokenValid

} from '../../utils/authStorage'


import {

    axiosClient,

    validarIdentidadSolicitud,

    capturarSesionSolicitud,

    validarSesionSolicitud

} from '../../api/axiosClient'


const USUARIO_ID = 1

const OTRO_USUARIO_ID = 2

const TOKEN = 'token-ficticio-usuario-1'

const OTRO_TOKEN = 'token-ficticio-usuario-2'

const SESSION_ID = 'sesion-original'

const NUEVA_SESSION_ID = 'sesion-nueva'


// Configurar una sesión ficticia.
const configurarSesion = ({

    usuarioId = USUARIO_ID,

    token = TOKEN,

    sessionId = SESSION_ID,

    tokenValido = true,

    payloadId = usuarioId

} = {}) => {

    getSession.mockReturnValue({

        token,

        sessionId,

        usuario: {

            id: usuarioId,

            rol: 'admin'

        }

    })

    getToken.mockReturnValue(token)

    getSessionId.mockReturnValue(sessionId)

    isTokenValid.mockImplementation(

        valor => tokenValido && valor === token

    )

    jwtDecode.mockReturnValue({

        id: payloadId,

        rol: 'admin'

    })

}


// Simular una respuesta HTTP exitosa.
const respuestaCorrecta = config => ({

    data: {

        message: 'Operación correcta'

    },

    status: 200,

    statusText: 'OK',

    headers: {},

    config

})


// Simular una respuesta HTTP de error.
const respuestaError = (config, status = 401) => {

    const error = new Error(
        `Error HTTP ${status}`
    )

    error.config = config

    error.response = {

        status,

        data: {

            message: 'Error de prueba'

        },

        config

    }

    return error

}


// Controlar cuándo se resuelve una solicitud.
const crearPromesaControlada = () => {

    let resolve

    let reject

    const promise = new Promise((res, rej) => {

        resolve = res

        reject = rej

    })

    return {

        promise,

        resolve,

        reject

    }

}


// Guardar el adaptador original de Axios.
const adaptadorOriginal =
    axiosClient.defaults.adapter


beforeEach(() => {

    vi.resetAllMocks()

    configurarSesion()

    // Ninguna prueba realiza solicitudes reales.
    axiosClient.defaults.adapter = vi.fn(

        async config => respuestaCorrecta(config)

    )

})


afterEach(() => {

    axiosClient.defaults.adapter =
        adaptadorOriginal

    vi.restoreAllMocks()

})


// ========================================
// 1. IDENTIDAD DEL USUARIO
// ========================================

describe('Validación de identidad', () => {

    it('acepta al propietario de la operación', () => {

        expect(

            validarIdentidadSolicitud(USUARIO_ID)

        ).toBe(TOKEN)

    })


    it('rechaza identificadores de usuario inválidos', () => {

        const idsInvalidos = [

            null,

            undefined,

            0,

            -1,

            1.5,

            '1',

            2147483648

        ]

        for (const id of idsInvalidos) {

            expect(() =>

                validarIdentidadSolicitud(id)

            ).toThrow(
                'La sesión actual no corresponde'
            )

        }

    })


    it('rechaza operaciones pertenecientes a otro usuario', () => {

        expect(() =>

            validarIdentidadSolicitud(
                OTRO_USUARIO_ID
            )

        ).toThrow(
            'La sesión actual no corresponde'
        )

    })


    it('rechaza un token inválido o expirado', () => {

        configurarSesion({

            tokenValido: false

        })

        expect(() =>

            validarIdentidadSolicitud(USUARIO_ID)

        ).toThrow(
            'La sesión actual no corresponde'
        )

    })


    it('rechaza un token cuya identidad no coincide', () => {

        configurarSesion({

            payloadId: OTRO_USUARIO_ID

        })

        expect(() =>

            validarIdentidadSolicitud(USUARIO_ID)

        ).toThrow(
            'La identidad del token no coincide'
        )

    })

})


// ========================================
// 2. CAPTURA Y VALIDACIÓN DE SESIONES
// ========================================

describe('Protección de sesiones', () => {

    it('captura la identidad completa de la sesión', () => {

        const sesion =
            capturarSesionSolicitud(USUARIO_ID)

        expect(sesion).toEqual({

            usuarioId: USUARIO_ID,

            token: TOKEN,

            sessionId: SESSION_ID

        })

        expect(

            Object.isFrozen(sesion)

        ).toBe(true)

    })


    it('rechaza una sesión sin identificador', () => {

        configurarSesion({

            sessionId: null

        })

        expect(() =>

            capturarSesionSolicitud(USUARIO_ID)

        ).toThrow(
            'Debes cerrar sesión e iniciar nuevamente'
        )

    })


    it('acepta una sesión que no ha cambiado', () => {

        const original =
            capturarSesionSolicitud(USUARIO_ID)

        expect(

            validarSesionSolicitud(original)

        ).toEqual(original)

    })


    it('rechaza una sesión de referencia inexistente', () => {

        expect(() =>

            validarSesionSolicitud(null)

        ).toThrow(
            'No existe una sesión de referencia'
        )

    })


    it('detecta un cambio de usuario', () => {

        const original =
            capturarSesionSolicitud(USUARIO_ID)

        configurarSesion({

            usuarioId: OTRO_USUARIO_ID,

            token: OTRO_TOKEN,

            sessionId: NUEVA_SESSION_ID

        })

        expect(() =>

            validarSesionSolicitud(original)

        ).toThrow(
            'La sesión actual no corresponde'
        )

    })


    it('detecta un cambio de token', () => {

        const original =
            capturarSesionSolicitud(USUARIO_ID)

        configurarSesion({

            token: 'nuevo-token-ficticio'

        })

        expect(() =>

            validarSesionSolicitud(original)

        ).toThrow(
            'La sesión cambió durante la operación'
        )

    })


    it('detecta un nuevo inicio de sesión con el mismo token', () => {

        const original =
            capturarSesionSolicitud(USUARIO_ID)

        configurarSesion({

            sessionId: NUEVA_SESSION_ID

        })

        expect(() =>

            validarSesionSolicitud(original)

        ).toThrow(
            'La sesión cambió durante la operación'
        )

    })

})


// ========================================
// 3. INTERCEPTOR DE SOLICITUDES
// ========================================

describe('Interceptor de solicitudes', () => {

    it('adjunta el token y la identidad de sesión', async () => {

        const respuesta =
            await axiosClient.get('/pagos')

        expect(

            respuesta.config.headers.get(
                'Authorization'
            )

        ).toBe(`Bearer ${TOKEN}`)

        expect(

            respuesta.config.tokenSolicitud

        ).toBe(TOKEN)

        expect(

            respuesta.config.sessionIdSolicitud

        ).toBe(SESSION_ID)

    })


    it('no adjunta el token a la solicitud de login', async () => {

        const respuesta =
            await axiosClient.post('/auth/login', {})

        expect(

            respuesta.config.headers.has(
                'Authorization'
            )

        ).toBe(false)

        expect(

            respuesta.config.tokenSolicitud

        ).toBeUndefined()

    })


    it('permite una solicitud protegida con sesión válida', async () => {

        const respuesta =
            await axiosClient.post('/pagos', {}, {

                usuarioEsperadoId: USUARIO_ID,

                tokenEsperado: TOKEN,

                sessionIdEsperado: SESSION_ID

            })

        expect(respuesta.status).toBe(200)

        expect(

            axiosClient.defaults.adapter

        ).toHaveBeenCalledTimes(1)

    })


    it('bloquea una solicitud de otro usuario antes de enviarla', async () => {

        await expect(

            axiosClient.post('/pagos', {}, {

                usuarioEsperadoId: OTRO_USUARIO_ID

            })

        ).rejects.toThrow(
            'La sesión actual no corresponde'
        )

        expect(

            axiosClient.defaults.adapter

        ).not.toHaveBeenCalled()

    })


    it('bloquea una solicitud con un token anterior', async () => {

        await expect(

            axiosClient.post('/pagos', {}, {

                usuarioEsperadoId: USUARIO_ID,

                tokenEsperado: OTRO_TOKEN,

                sessionIdEsperado: SESSION_ID

            })

        ).rejects.toThrow(
            'La sesión cambió antes de enviar la solicitud'
        )

        expect(

            axiosClient.defaults.adapter

        ).not.toHaveBeenCalled()

    })


    it('bloquea una solicitud de una sesión anterior', async () => {

        await expect(

            axiosClient.post('/pagos', {}, {

                usuarioEsperadoId: USUARIO_ID,

                tokenEsperado: TOKEN,

                sessionIdEsperado: NUEVA_SESSION_ID

            })

        ).rejects.toThrow(
            'La sesión original ya no está activa'
        )

        expect(

            axiosClient.defaults.adapter

        ).not.toHaveBeenCalled()

    })

})


// ========================================
// 4. INTERCEPTOR DE RESPUESTAS
// ========================================

describe('Interceptor de respuestas', () => {

    it('cierra la sesión cuando recibe un 401 de la sesión actual', async () => {

        const evento = vi.spyOn(

            window,

            'dispatchEvent'

        )

        axiosClient.defaults.adapter = vi.fn(

            async config => {

                throw respuestaError(config, 401)

            }

        )

        await expect(

            axiosClient.get('/pagos')

        ).rejects.toThrow('Error HTTP 401')

        expect(

            clearSession

        ).toHaveBeenCalledTimes(1)

        expect(evento).toHaveBeenCalledWith(

            expect.objectContaining({

                type: 'auth:unauthorized'

            })

        )

    })


    it('no cierra la sesión por un 401 del login', async () => {

        axiosClient.defaults.adapter = vi.fn(

            async config => {

                throw respuestaError(config, 401)

            }

        )

        await expect(

            axiosClient.post('/auth/login', {})

        ).rejects.toThrow('Error HTTP 401')

        expect(

            clearSession

        ).not.toHaveBeenCalled()

    })


    it('no cierra la sesión por una respuesta 403', async () => {

        axiosClient.defaults.adapter = vi.fn(

            async config => {

                throw respuestaError(config, 403)

            }

        )

        await expect(

            axiosClient.get('/pagos')

        ).rejects.toThrow('Error HTTP 403')

        expect(

            clearSession

        ).not.toHaveBeenCalled()

    })


    it('protege al nuevo usuario frente a un 401 antiguo', async () => {

        const iniciada =
            crearPromesaControlada()

        const respuesta =
            crearPromesaControlada()

        axiosClient.defaults.adapter = vi.fn(

            config => {

                iniciada.resolve(config)

                return respuesta.promise

            }

        )

        const solicitud =
            axiosClient.get('/pagos')

        const comprobacion = expect(

            solicitud

        ).rejects.toThrow('Error HTTP 401')

        const config =
            await iniciada.promise

        // Cambiar de usuario mientras la petición
        // original continúa pendiente.
        configurarSesion({

            usuarioId: OTRO_USUARIO_ID,

            token: OTRO_TOKEN,

            sessionId: NUEVA_SESSION_ID

        })

        respuesta.reject(

            respuestaError(config, 401)

        )

        await comprobacion

        expect(

            clearSession

        ).not.toHaveBeenCalled()

    })


    it('protege una nueva sesión del mismo usuario frente a un 401 antiguo', async () => {

        const iniciada =
            crearPromesaControlada()

        const respuesta =
            crearPromesaControlada()

        axiosClient.defaults.adapter = vi.fn(

            config => {

                iniciada.resolve(config)

                return respuesta.promise

            }

        )

        const solicitud =
            axiosClient.get('/pagos')

        const comprobacion = expect(

            solicitud

        ).rejects.toThrow('Error HTTP 401')

        const config =
            await iniciada.promise

        // Mismo usuario y mismo token,
        // pero una sesión diferente.
        configurarSesion({

            sessionId: NUEVA_SESSION_ID

        })

        respuesta.reject(

            respuestaError(config, 401)

        )

        await comprobacion

        expect(

            clearSession

        ).not.toHaveBeenCalled()

    })


    it('detecta un cambio de sesión durante una respuesta exitosa', async () => {

        const original =
            capturarSesionSolicitud(USUARIO_ID)

        const iniciada =
            crearPromesaControlada()

        const respuesta =
            crearPromesaControlada()

        axiosClient.defaults.adapter = vi.fn(

            config => {

                iniciada.resolve(config)

                return respuesta.promise

            }

        )

        const solicitud =
            axiosClient.get('/pagos', {

                usuarioEsperadoId: original.usuarioId,

                tokenEsperado: original.token,

                sessionIdEsperado: original.sessionId

            })

        const config =
            await iniciada.promise

        configurarSesion({

            sessionId: NUEVA_SESSION_ID

        })

        respuesta.resolve(

            respuestaCorrecta(config)

        )

        const resultado = await solicitud

        expect(resultado.status).toBe(200)

        // Reproduce la validación posterior
        // utilizada por las operaciones protegidas.
        expect(() =>

            validarSesionSolicitud(original)

        ).toThrow(
            'La sesión cambió durante la operación'
        )

        expect(

            clearSession

        ).not.toHaveBeenCalled()

    })

})
import {
    PAGOS_REGISTRO_QA_MODE,
    UUID_V4_REGEX,
    esIdValido,
    sonDatosPagoValidos,
    coincidenDatosPago
} from './pagoOperacionUtils'


const PREFIX =
    'credit-control:qa:pago-pendiente:v1'


export const PAGO_STORAGE_EVENT =
    'pagos:operacion-pendiente'


export const obtenerStorageKey = usuarioId => {

    const entorno = import.meta.env.VITE_API_URL

    if (!esIdValido(usuarioId) || !entorno) {

        throw new Error(
            'No se pudo identificar al usuario o al entorno.'
        )

    }

    return [
        PREFIX,
        encodeURIComponent(entorno),
        usuarioId
    ].join(':')

}


const validarOperacion = (operacion, usuarioId) => (

    operacion?.version === 1 &&

    operacion.usuarioId === usuarioId &&

    typeof operacion.idempotencyKey === 'string' &&

    UUID_V4_REGEX.test(operacion.idempotencyKey) &&

    typeof operacion.creadaEn === 'string' &&

    Number.isFinite(Date.parse(operacion.creadaEn)) &&

    sonDatosPagoValidos(operacion.datos) &&

    Object.keys(operacion.datos).length === 3

)


const notificarCambio = usuarioId => {

    window.dispatchEvent(

        new CustomEvent(PAGO_STORAGE_EVENT, {

            detail: {
                storageKey: obtenerStorageKey(usuarioId)
            }

        })

    )

}


export const obtenerOperacionPendiente = usuarioId => {

    if (!import.meta.env.DEV) return null

    const contenido = localStorage.getItem(
        obtenerStorageKey(usuarioId)
    )

    if (contenido === null) return null

    let operacion

    try {

        operacion = JSON.parse(contenido)

    } catch {

        throw new Error(
            'No fue posible recuperar la operación almacenada.'
        )

    }

    if (!validarOperacion(operacion, usuarioId)) {

        throw new Error(
            'La operación almacenada contiene datos inválidos.'
        )

    }

    return Object.freeze({

        ...operacion,

        datos: Object.freeze({
            ...operacion.datos
        })

    })

}


export const guardarOperacionPendiente = ({
    usuarioId,
    idempotencyKey,
    datos
}) => {

    if (!PAGOS_REGISTRO_QA_MODE) {

        throw new Error(
            'El registro de pagos QA está deshabilitado.'
        )

    }

    if (obtenerOperacionPendiente(usuarioId)) {

        throw new Error(
            'Ya existe una operación pendiente de resolución.'
        )

    }

    const operacion = {

        version: 1,
        usuarioId,
        idempotencyKey,
        creadaEn: new Date().toISOString(),

        datos: {
            ...datos
        }

    }

    if (!validarOperacion(operacion, usuarioId)) {

        throw new Error(
            'No fue posible preparar la operación.'
        )

    }

    localStorage.setItem(

        obtenerStorageKey(usuarioId),

        JSON.stringify(operacion)

    )

    notificarCambio(usuarioId)

    return obtenerOperacionPendiente(usuarioId)

}


export const validarOperacionActual = operacion => {

    const actual = obtenerOperacionPendiente(
        operacion.usuarioId
    )

    if (
        !actual ||
        actual.idempotencyKey !== operacion.idempotencyKey ||
        !coincidenDatosPago(actual.datos, operacion.datos)
    ) {

        throw new Error(
            'La operación pendiente cambió. Vuelve a consultarla.'
        )

    }

    return actual

}


export const eliminarOperacionPendiente = operacion => {

    validarOperacionActual(operacion)

    localStorage.removeItem(
        obtenerStorageKey(operacion.usuarioId)
    )

    notificarCambio(operacion.usuarioId)

}


export const ejecutarConBloqueoOperacion = async (
    usuarioId,
    callback
) => {

    if (!PAGOS_REGISTRO_QA_MODE) {

        throw new Error(
            'El registro de pagos QA está deshabilitado.'
        )

    }

    if (typeof navigator.locks?.request !== 'function') {

        throw new Error(
            'El navegador no permite coordinar operaciones entre pestañas.'
        )

    }

    return navigator.locks.request(

        `${obtenerStorageKey(usuarioId)}:lock`,

        {
            mode: 'exclusive',
            ifAvailable: true
        },

        async lock => {

            if (!lock) {

                throw new Error(
                    'Otra pestaña está procesando una operación.'
                )

            }

            return await callback()

        }

    )

}
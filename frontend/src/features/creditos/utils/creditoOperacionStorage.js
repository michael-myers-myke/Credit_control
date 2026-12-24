import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'

import {
    CREDITOS_REGISTRO_QA_MODE,
    CREDITOS_PREVIEW_QA_MODE
} from './creditoConfig'



const STORAGE_PREFIX =
    'credit-control:qa:credito-pendiente:v1'

const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i


// Construir una clave independiente por usuario y API
export const obtenerStorageKey = usuarioId => {

    if (
        !Number.isInteger(usuarioId) ||
        usuarioId <= 0
    ) {

        throw new Error(
            'No se pudo identificar al usuario.'
        )

    }

    const entorno = import.meta.env.VITE_API_URL

    if (!entorno) {

        throw new Error(
            'No se pudo identificar el entorno de la API.'
        )

    }

    return [
        STORAGE_PREFIX,
        encodeURIComponent(entorno),
        usuarioId
    ].join(':')

}



// Ejecutar una operación bajo un bloqueo exclusivo
export const ejecutarConBloqueoOperacion = async (
    usuarioId,
    operacion
) => {

    if (
        !CREDITOS_REGISTRO_QA_MODE ||
        !CREDITOS_PREVIEW_QA_MODE
    ) {

        throw new Error(
            'Las operaciones persistentes de QA no están habilitadas.'
        )

    }


    if (
        typeof navigator.locks?.request !== 'function'
    ) {

        throw new Error(
            'El navegador no permite coordinar operaciones entre pestañas.'
        )

    }


    const lockName =
        `${obtenerStorageKey(usuarioId)}:lock`


    return navigator.locks.request(

        lockName,

        {

            mode: 'exclusive',

            ifAvailable: true

        },

        async lock => {

            if (!lock) {

                throw new Error(
                    'Otra pestaña está procesando una operación. Espera a que termine y vuelve a consultar.'
                )

            }

            return await operacion()

        }

    )

}



const notificarCambioOperacion = usuarioId => {

    window.dispatchEvent(

        new CustomEvent(

            'creditos:operacion-pendiente',

            {

                detail: {

                    storageKey:
                        obtenerStorageKey(usuarioId)

                }

            }

        )

    )

}



// Validar la estructura del registro almacenado
const esOperacionValida = (operacion, usuarioId) => {

    const datos = operacion?.datos

    return (

        operacion?.version === 1 &&

        operacion?.usuarioId === usuarioId &&

        typeof operacion?.idempotencyKey === 'string' &&

        UUID_V4_REGEX.test(operacion.idempotencyKey) &&

        typeof operacion?.creadaEn === 'string' &&

        Number.isFinite(Date.parse(operacion.creadaEn)) &&

        datos != null &&

        Object.keys(datos).length === 6 &&

        Number.isInteger(datos.cliente_id) &&

        datos.cliente_id > 0 &&

        typeof datos.monto === 'string' &&

        /^\d{1,10}(\.\d{1,2})?$/.test(datos.monto) &&

        Number(datos.monto) > 0 &&

        typeof datos.tasa_interes === 'string' &&

        /^\d{1,3}(\.\d{1,2})?$/.test(datos.tasa_interes) &&

        Number(datos.tasa_interes) <= 100 &&

        Number.isInteger(datos.num_cuotas) &&

        datos.num_cuotas >= 1 &&

        datos.num_cuotas <= 365 &&

        ['semanal', 'quincenal'].includes(
            datos.periodicidad
        ) &&

        typeof datos.fecha_desembolso === 'string' &&

        /^\d{4}-\d{2}-\d{2}$/.test(
            datos.fecha_desembolso
        )

    )

}


// Recuperar una operación pendiente
export const obtenerOperacionPendiente = usuarioId => {

    if (!RECUPERACION_DISPONIBLE) return null

    const storageKey = obtenerStorageKey(usuarioId)

    const contenido = localStorage.getItem(storageKey)

    if (contenido === null) return null

    let operacion

    try {

        operacion = JSON.parse(contenido)

    } catch {

        throw new Error(
            'La operación almacenada no se puede recuperar.'
        )

    }

    if (!esOperacionValida(operacion, usuarioId)) {

        throw new Error(
            'La operación almacenada presenta datos inválidos.'
        )

    }

    return Object.freeze({

        ...operacion,

        datos: Object.freeze({
            ...operacion.datos
        })

    })

}


// Guardar antes de enviar la solicitud
export const guardarOperacionPendiente = ({
    usuarioId,
    idempotencyKey,
    datos
}) => {

    if (!CREDITOS_REGISTRO_QA_MODE || !CREDITOS_PREVIEW_QA_MODE) {

        throw new Error(
            'La persistencia QA no está habilitada.'
        )

    }

    const existente =
        obtenerOperacionPendiente(usuarioId)

    if (existente) {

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

    if (!esOperacionValida(operacion, usuarioId)) {

        throw new Error(
            'No fue posible preparar la operación pendiente.'
        )

    }

    const storageKey = obtenerStorageKey(usuarioId)

    localStorage.setItem(

        storageKey,

        JSON.stringify(operacion)

    )

    notificarCambioOperacion(usuarioId)

    return Object.freeze({

        ...operacion,

        datos: Object.freeze({
            ...operacion.datos
        })

    })

}


// Eliminar únicamente la operación correspondiente
export const eliminarOperacionPendiente = ({
    usuarioId,
    idempotencyKey
}) => {

    if (!RECUPERACION_DISPONIBLE) return false

    const existente =
        obtenerOperacionPendiente(usuarioId)

    if (!existente) return true

    if (existente.idempotencyKey !== idempotencyKey) {

        throw new Error(
            'La operación almacenada no coincide.'
        )

    }

    localStorage.removeItem(
        obtenerStorageKey(usuarioId)
    )

    notificarCambioOperacion(usuarioId)

    return true

}

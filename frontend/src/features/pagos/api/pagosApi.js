import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'
import {
    axiosClient,
    capturarSesionSolicitud,
    validarSesionSolicitud
} from '../../../api/axiosClient'

import {
    PAGOS_REGISTRO_QA_MODE,
    UUID_V4_REGEX,
    esIdValido,
    sonDatosPagoValidos,
    sonDatosOperacionValidos,
    validarPagoConfirmado,
    validarOperacionRemota
} from '../utils/pagoOperacionUtils'


// ========================================
// CONSULTAS
// ========================================


// Obtener historial general.
export const obtenerPagos = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos',
        { signal }
    )

    return response.data

}


// Obtener cuotas pendientes.
export const obtenerCuotasPendientes = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/cuotas-pendientes',
        { signal }
    )

    return response.data

}


// Obtener indicadores.
export const obtenerResumenPagos = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/resumen',
        { signal }
    )

    return response.data

}


// Obtener historial por crédito.
export const obtenerPagosPorCredito = async ({
    creditoId,
    signal
}) => {

    const response = await axiosClient.get(
        `/pagos/credito/${creditoId}`,
        { signal }
    )

    return response.data

}


// ========================================
// VALIDACIONES DE OPERACIONES
// ========================================


const validarSolicitudPago = operacion => {

    const {
        datos,
        usuarioId,
        idempotencyKey,
        version
    } = operacion ?? {}

    if (
        !esIdValido(usuarioId) ||
        typeof idempotencyKey !== 'string' ||
        !UUID_V4_REGEX.test(idempotencyKey)
    ) {

        throw new Error(
            'La identidad de la operación no es válida.'
        )

    }

    const datosValidos =
        version === 1

            ? sonDatosPagoValidos(datos)

            : version === 2 &&
            sonDatosOperacionValidos(datos)

    if (!datosValidos) {

        throw new Error(
            'Los datos de la operación no son válidos.'
        )

    }

    const sesion =
        operacion.sesionEsperada ??
        capturarSesionSolicitud(usuarioId)

    if (sesion.usuarioId !== usuarioId) {

        throw new Error(
            'La sesión no corresponde al propietario de la operación.'
        )

    }

    validarSesionSolicitud(sesion)

    return sesion
}


const configurarSolicitudProtegida = sesion => ({

    usuarioEsperadoId: sesion.usuarioId,

    tokenEsperado: sesion.token,

    sessionIdEsperado: sesion.sessionId

})


const validarSesionRespuesta = ({
    response,
    sesionOriginal
}) => {

    validarSesionSolicitud(sesionOriginal)

    if (
        response.config?.tokenSolicitud !==
        sesionOriginal.token ||

        response.config?.sessionIdSolicitud !==
        sesionOriginal.sessionId
    ) {

        throw new Error(
            'La respuesta pertenece a una sesión diferente.'
        )

    }

}


// ========================================
// REGISTRO DE PAGOS
// ========================================


export const registrarPago = async operacion => {

    if (!PAGOS_REGISTRO_QA_MODE) {

        throw new Error(
            'El registro de pagos QA está deshabilitado.'
        )

    }

    if (operacion?.version !== 2) {

        throw new Error(
            'Esta operación antigua solo puede verificarse.'
        )

    }

    const {
        datos,
        usuarioId,
        idempotencyKey
    } = operacion

    const sesionOriginal =
        validarSolicitudPago(operacion)

    const response = await axiosClient.post(

        '/pagos',

        datos,

        {
            ...configurarSolicitudProtegida(
                sesionOriginal
            ),

            headers: {
                'Idempotency-Key': idempotencyKey
            }
        }

    )

    validarSesionRespuesta({
        response,
        sesionOriginal
    })

    if (![200, 201].includes(response.status)) {

        throw new Error(
            'Respuesta inesperada del servidor.'
        )

    }

    const pago = validarPagoConfirmado({

        pago: response.data?.pago,

        datos,

        usuarioId

    })

    return {
        pago,
        reutilizado: response.status === 200
    }

}


// ========================================
// RECUPERACIÓN DE OPERACIONES
// ========================================


export const verificarOperacionPago = async operacion => {

    if (!RECUPERACION_DISPONIBLE) {

        throw new Error(
            'La recuperación de operaciones QA está deshabilitada.'
        )

    }

    const sesionOriginal =
        validarSolicitudPago(operacion)

    const {
        datos,
        usuarioId,
        idempotencyKey
    } = operacion

    const response = await axiosClient.get(

        `/pagos/operaciones/${idempotencyKey}`,

        configurarSolicitudProtegida(
            sesionOriginal
        )

    )

    validarSesionRespuesta({
        response,
        sesionOriginal
    })

    if (response.status !== 200) {

        throw new Error(
            'Respuesta inesperada del servidor.'
        )

    }

    const resultado = response.data

    if (resultado?.estado === 'no_verificable') {

        return {
            estado: 'no_verificable'
        }

    }

    if (resultado?.estado === 'registrada') {

        return {

            estado: 'registrada',

            pago: validarPagoConfirmado({

                pago: resultado.pago,

                datos,

                usuarioId

            })

        }

    }

    if (
        [
            'pendiente',
            'rechazada',
            'descartada',
            'desactualizada'
        ].includes(resultado?.estado)
    ) {

        const operacionRemota =
            validarOperacionRemota({

                operacion: resultado.operacion,

                original: operacion

            })

        if (
            operacionRemota.estado !== resultado.estado
        ) {

            throw new Error(
                'El estado de la operación no coincide con la respuesta.'
            )

        }

        if (
            resultado.estado === 'desactualizada' &&
            (
                operacion.version !== 2 ||
                operacionRemota.codigo_rechazo !==
                'SALDO_DESACTUALIZADO'
            )
        ) {

            throw new Error(
                'La resolución por saldo desactualizado no es válida.'
            )

        }

        return {

            estado: resultado.estado,

            operacion: operacionRemota

        }

    }

    throw new Error(
        'El estado de la operación no es válido.'
    )

}


// ========================================
// REVISIÓN ADMINISTRATIVA
// ========================================


export const obtenerOperacionesRevision = async ({
    administradorId,
    signal
}) => {

    const sesionOriginal =
        capturarSesionSolicitud(administradorId)

    const response = await axiosClient.get(

        '/pagos/operaciones/revision',

        {
            signal,

            ...configurarSolicitudProtegida(
                sesionOriginal
            )
        }

    )

    validarSesionRespuesta({
        response,
        sesionOriginal
    })

    if (
        response.status !== 200 ||
        !Array.isArray(response.data)
    ) {

        throw new Error(
            'La respuesta de operaciones no es válida.'
        )

    }

    return response.data

}


export const descartarOperacionPago = async ({
    administradorId,
    operacion,
    motivo,
    sesionEsperada
}) => {

    if (!PAGOS_REGISTRO_QA_MODE) {

        throw new Error(
            'La resolución administrativa QA está deshabilitada.'
        )

    }

    if (
        !esIdValido(operacion?.usuarioId) ||
        typeof operacion?.idempotencyKey !== 'string' ||
        !UUID_V4_REGEX.test(
            operacion.idempotencyKey
        ) ||
        !(
            (
                operacion.version === 1 &&
                sonDatosPagoValidos(operacion.datos) &&
                operacion.datos.saldo_esperado == null
            ) ||
            (
                operacion.version === 2 &&
                sonDatosOperacionValidos(operacion.datos)
            )
        )
    ) {

        throw new Error(
            'Los datos de la operación no son válidos.'
        )

    }

    if (
        typeof motivo !== 'string' ||
        motivo.trim().length < 10 ||
        motivo.trim().length > 500
    ) {

        throw new Error(
            'El motivo debe contener entre 10 y 500 caracteres.'
        )

    }

    const sesionOriginal =
        sesionEsperada ??
        capturarSesionSolicitud(administradorId)

    if (
        sesionOriginal.usuarioId !== administradorId
    ) {

        throw new Error(
            'La sesión administrativa no coincide.'
        )

    }

    validarSesionSolicitud(sesionOriginal)

    const response = await axiosClient.patch(

        `/pagos/operaciones/${operacion.usuarioId}/${operacion.idempotencyKey}/descartar`,

        {
            ...operacion.datos,

            motivo: motivo.trim()
        },

        configurarSolicitudProtegida(
            sesionOriginal
        )

    )

    validarSesionRespuesta({
        response,
        sesionOriginal
    })

    if (
        response.status !== 200 ||
        response.data?.estado !== 'descartada'
    ) {

        throw new Error(
            'No fue posible confirmar el descarte.'
        )

    }

    const operacionRemota =
        validarOperacionRemota({

            operacion: response.data.operacion,

            original: operacion

        })

    if (operacionRemota.estado !== 'descartada') {

        throw new Error(
            'El estado de resolución no es válido.'
        )

    }

    return {

        estado: 'descartada',

        operacion: operacionRemota

    }

}
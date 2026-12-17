import {
    axiosClient,
    validarIdentidadSolicitud
} from '../../../api/axiosClient'

import {
    PAGOS_REGISTRO_QA_MODE,
    UUID_V4_REGEX,
    sonDatosPagoValidos,
    validarPagoConfirmado
} from '../utils/pagoOperacionUtils'

import { AxiosError } from 'axios'

// Simulación temporal de pérdida de confirmación en QA
let simularPerdidaConfirmacionQA = true


// Obtener historial general
export const obtenerPagos = async ({ signal } = {}) => {

    const response = await axiosClient.get(
        '/pagos',
        { signal }
    )

    return response.data

}


// Obtener cuotas pendientes
export const obtenerCuotasPendientes = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/cuotas-pendientes',
        { signal }
    )

    return response.data

}


// Obtener indicadores
export const obtenerResumenPagos = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/resumen',
        { signal }
    )

    return response.data

}


// Obtener historial por crédito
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

const validarSolicitudPago = ({
    datos,
    usuarioId,
    idempotencyKey
}) => {

    if (!PAGOS_REGISTRO_QA_MODE) {

        throw new Error(
            'El registro de pagos QA está deshabilitado.'
        )

    }

    if (
        typeof idempotencyKey !== 'string' ||
        !UUID_V4_REGEX.test(idempotencyKey) ||
        !sonDatosPagoValidos(datos)
    ) {

        throw new Error(
            'Los datos de la operación no son válidos.'
        )

    }

    return validarIdentidadSolicitud(usuarioId)

}


export const registrarPago = async operacion => {

    const {
        datos,
        usuarioId,
        idempotencyKey
    } = operacion

    const tokenOriginal =
        validarSolicitudPago(operacion)

    const response = await axiosClient.post(

        '/pagos',

        datos,

        {
            usuarioEsperadoId: usuarioId,

            headers: {
                'Idempotency-Key': idempotencyKey
            }
        }

    )


    // Simular pérdida de confirmación después del registro
    if (
        import.meta.env.DEV &&
        PAGOS_REGISTRO_QA_MODE &&
        simularPerdidaConfirmacionQA &&
        response.status === 201
    ) {

        simularPerdidaConfirmacionQA = false

        console.warn(
            '[QA] Pérdida de confirmación simulada.',
            {
                pagoId: response.data?.pago?.id,
                idempotencyKey
            }
        )

        throw new AxiosError(
            'Pérdida de confirmación simulada en QA',
            'ERR_NETWORK',
            response.config,
            response.request
        )

    }

    if (
        validarIdentidadSolicitud(usuarioId) !== tokenOriginal ||
        response.config?.tokenSolicitud !== tokenOriginal
    ) {

        throw new Error(
            'La sesión cambió durante la operación.'
        )

    }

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


export const verificarOperacionPago = async operacion => {

    const {
        datos,
        usuarioId,
        idempotencyKey
    } = operacion

    const tokenOriginal =
        validarSolicitudPago(operacion)

    const response = await axiosClient.get(

        `/pagos/operaciones/${idempotencyKey}`,

        {
            usuarioEsperadoId: usuarioId
        }

    )

    if (
        validarIdentidadSolicitud(usuarioId) !== tokenOriginal ||
        response.config?.tokenSolicitud !== tokenOriginal
    ) {

        throw new Error(
            'La sesión cambió durante la verificación.'
        )

    }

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

    if (resultado?.estado !== 'registrada') {

        throw new Error(
            'El estado de la operación no es válido.'
        )

    }

    return {

        estado: 'registrada',

        pago: validarPagoConfirmado({

            pago: resultado.pago,
            datos,
            usuarioId

        })

    }

}
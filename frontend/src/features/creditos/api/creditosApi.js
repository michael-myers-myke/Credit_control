import { PRODUCCION_ACTIVA, RECUPERACION_DISPONIBLE } from '../../../config/operaciones'

import {
    axiosClient,
    validarIdentidadSolicitud
} from '../../../api/axiosClient'

import {
    CREDITOS_REGISTRO_QA_MODE,
    CREDITOS_PREVIEW_QA_MODE
} from '../utils/creditoConfig'

import {
    coincidenDatosOperacion
} from '../utils/creditoOperacionUtils'


const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i


const validarModoQA = () => {

    if (
        !RECUPERACION_DISPONIBLE ||
        !CREDITOS_REGISTRO_QA_MODE ||
        !CREDITOS_PREVIEW_QA_MODE
    ) {

        throw new Error(
            'Las operaciones persistentes de QA no están habilitadas.'
        )

    }

}


const validarClave = idempotencyKey => {

    if (
        typeof idempotencyKey !== 'string' ||
        !UUID_V4_REGEX.test(idempotencyKey)
    ) {

        throw new Error(
            'La clave de idempotencia no es válida.'
        )

    }

}


// Validar que el servidor confirmó la operación correcta
const validarCreditoConfirmado = ({
    credito,
    datos,
    usuarioId,
    exigirPropietario = false
}) => {

    if (
        !Number.isInteger(credito?.id) ||
        credito.id <= 0 ||
        credito.id > 2147483647
    ) {

        throw new Error(
            'El servidor no devolvió un identificador de crédito válido.'
        )

    }


    if (
        !coincidenDatosOperacion(datos, credito)
    ) {

        throw new Error(
            'Los datos confirmados por el servidor no coinciden con la operación original.'
        )

    }


    if (
        (
            exigirPropietario ||
            Object.hasOwn(credito, 'usuario_id')
        ) &&
        credito.usuario_id !== usuarioId
    ) {

        throw new Error(
            'El crédito confirmado no pertenece al usuario de la operación.'
        )

    }

}


// Obtener todos los créditos
export const obtenerCreditos = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/creditos',
        { signal }
    )

    return response.data

}


// Obtener un crédito por ID
export const obtenerCreditoPorId = async ({
    id,
    signal
}) => {

    const response = await axiosClient.get(
        `/creditos/${id}`,
        { signal }
    )

    return response.data

}


// Solicitar vista previa
export const obtenerVistaPreviaCredito = async datos => {

    if (!RECUPERACION_DISPONIBLE) {

        throw new Error(
            'Vista previa QA no disponible.'
        )

    }

    const response = await axiosClient.post(
        '/creditos/vista-previa',
        datos
    )

    return response.data

}


// Registrar con idempotencia
export const registrarCredito = async ({
    datos,
    idempotencyKey,
    usuarioId
}) => {

    validarModoQA()

    validarClave(idempotencyKey)

    const tokenOriginal =
        validarIdentidadSolicitud(usuarioId)


    const response = await axiosClient.post(

        '/creditos',

        datos,

        {

            usuarioEsperadoId: usuarioId,

            headers: {

                'Idempotency-Key': idempotencyKey

            }

        }

    )


    // Comprobar que la sesión no cambió
    if (
        validarIdentidadSolicitud(usuarioId) !==
        tokenOriginal
    ) {

        throw new Error(
            'La sesión cambió durante el registro. Recupera la operación nuevamente.'
        )

    }


    if (
        response.status !== 200 &&
        response.status !== 201
    ) {

        throw new Error(
            'El servidor devolvió un estado de registro inesperado.'
        )

    }


    validarCreditoConfirmado({

        credito: response.data,

        datos,

        usuarioId,

        exigirPropietario: true

    })


    return {

        credito: response.data,

        reutilizado: response.status === 200,

        status: response.status

    }

}


// Verificar una operación sin registrar créditos
export const verificarOperacionCredito = async ({
    idempotencyKey,
    usuarioId,
    datos
}) => {

    validarModoQA()

    validarClave(idempotencyKey)

    const tokenOriginal =
        validarIdentidadSolicitud(usuarioId)


    const response = await axiosClient.get(

        `/creditos/operaciones/${encodeURIComponent(idempotencyKey)}`,

        {

            usuarioEsperadoId: usuarioId

        }

    )


    if (
        validarIdentidadSolicitud(usuarioId) !==
        tokenOriginal
    ) {

        throw new Error(
            'La sesión cambió durante la verificación.'
        )

    }


    if (response.status !== 200) {

        throw new Error(
            'El servidor devolvió un estado de verificación inesperado.'
        )

    }


    const resultado = response.data


    if (
        resultado?.estado !== 'registrada' &&
        resultado?.estado !== 'no_registrada' &&
        resultado?.estado !== 'no_verificable'
    ) {

        throw new Error(
            'La respuesta de verificación no es válida.'
        )

    }


    if (resultado.estado === 'registrada') {

        validarCreditoConfirmado({

            credito: resultado.credito,

            datos,

            usuarioId

        })

    }


    return resultado

}



// Anular un crédito desde el módulo administrativo
export const anularCredito = async ({
    creditoId,
    usuarioId,
    motivo,
    tipoCancelacion
}) => {

    // Protección durante la integración
    if (
        !PRODUCCION_ACTIVA &&
        (!RECUPERACION_DISPONIBLE || import.meta.env.VITE_CREDITOS_ANULACION_QA !== 'true')
    ) {

        throw new Error(
            'La anulación de créditos QA no está habilitada.'
        )

    }


    if (
        !Number.isInteger(creditoId) ||
        creditoId <= 0 ||
        creditoId > 2147483647
    ) {

        throw new Error(
            'El identificador del crédito no es válido.'
        )

    }


    const tiposPermitidos = [
        'error_registro',
        'devolucion_completa'
    ]


    if (!tiposPermitidos.includes(tipoCancelacion)) {

        throw new Error(
            'El tipo de anulación no es válido.'
        )

    }


    const motivoNormalizado =
        typeof motivo === 'string'
            ? motivo.trim()
            : ''


    if (
        motivoNormalizado.length < 10 ||
        motivoNormalizado.length > 500
    ) {

        throw new Error(
            'El motivo debe tener entre 10 y 500 caracteres.'
        )

    }


    const tokenOriginal =
        validarIdentidadSolicitud(usuarioId)


    const response = await axiosClient.patch(

        `/creditos/${creditoId}/anular`,

        {

            motivo: motivoNormalizado,

            tipo_cancelacion: tipoCancelacion

        },

        {

            usuarioEsperadoId: usuarioId

        }

    )


    // Evitar procesar una respuesta de otra sesión
    if (
        validarIdentidadSolicitud(usuarioId) !==
        tokenOriginal
    ) {

        throw new Error(
            'La sesión cambió durante la anulación.'
        )

    }


    const resultado = response.data


    if (
        response.status !== 200 ||
        resultado?.credito?.id !== creditoId ||
        resultado.credito.estado !== 'cancelado'
    ) {

        throw new Error(
            'No fue posible validar la confirmación del servidor.'
        )

    }


    return resultado

}


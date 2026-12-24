import {

    axiosClient,

    capturarSesionSolicitud,

    validarSesionSolicitud

} from '../../../api/axiosClient'

import {

    esIdCajaValido,

    esFechaCajaValida,

    validarResumenCaja,

    validarMovimientosCaja

} from '../utils/cajaValidations'

import {
    obtenerFechaColombia
} from '../utils/cajaConfig'

import {
    cajaMovimientoSchema
} from '../Schemas/cajaSchema'


// ==========================================
// SOLICITUD PROTEGIDA
// ==========================================

const solicitudCaja = async ({

    usuarioId,

    sessionId,

    method,

    url,

    params,

    data,

    signal

}) => {


    const sesion = capturarSesionSolicitud(usuarioId)


    if (sesion.sessionId !== sessionId) {

        throw new Error(
            'La sesión no corresponde a la operación.'
        )

    }


    validarSesionSolicitud(sesion)


    const response = await axiosClient.request({

        method,

        url,

        params,

        data,

        signal,

        usuarioEsperadoId: usuarioId,

        tokenEsperado: sesion.token,

        sessionIdEsperado: sesion.sessionId

    })


    validarSesionSolicitud(sesion)


    if (

        response.config?.tokenSolicitud !== sesion.token ||

        response.config?.sessionIdSolicitud !== sesion.sessionId

    ) {

        throw new Error(
            'La respuesta corresponde a otra sesión.'
        )

    }


    return response

}


// ==========================================
// VALIDAR FILTROS DE CONSULTA
// ==========================================

const validarFiltrosCaja = ({
    rutaId,
    fecha
}) => {

    if (!esIdCajaValido(rutaId)) {

        throw new Error(
            'La ruta seleccionada no es válida.'
        )

    }


    if (!esFechaCajaValida(fecha)) {

        throw new Error(
            'La fecha seleccionada no es válida.'
        )

    }


    if (fecha > obtenerFechaColombia()) {

        throw new Error(
            'No se puede consultar una fecha futura.'
        )

    }

}


// ==========================================
// OBTENER RUTAS
// ==========================================

export const obtenerRutasCaja = async ({

    usuarioId,

    sessionId,

    signal

}) => {

    const response = await solicitudCaja({

        usuarioId,

        sessionId,

        method: 'get',

        url: '/rutas',

        signal

    })


    if (

        response.status !== 200 ||

        !Array.isArray(response.data)

    ) {

        throw new Error(
            'Respuesta de rutas inválida.'
        )

    }


    const rutasValidas = response.data.every(ruta =>

        esIdCajaValido(ruta?.id) &&

        typeof ruta.nombre === 'string' &&

        Boolean(ruta.nombre.trim())

    )


    if (!rutasValidas) {

        throw new Error(
            'La respuesta contiene rutas inválidas.'
        )

    }


    return response.data

}


// ==========================================
// CONSULTAR RESUMEN DE CAJA
// ==========================================

export const obtenerCaja = async ({

    rutaId,

    fecha,

    usuarioId,

    sessionId,

    signal

}) => {


    validarFiltrosCaja({
        rutaId,
        fecha
    })


    const response = await solicitudCaja({

        usuarioId,

        sessionId,

        method: 'get',

        url: '/caja',

        params: {

            ruta_id: rutaId,

            fecha

        },

        signal

    })


    if (response.status !== 200) {

        throw new Error(
            'Respuesta de caja inválida.'
        )

    }


    return validarResumenCaja({

        caja: response.data,

        rutaId,

        fecha

    })

}


// ==========================================
// CONSULTAR MOVIMIENTOS
// ==========================================

export const obtenerMovimientosCaja = async ({

    rutaId,

    fecha,

    usuarioId,

    sessionId,

    signal

}) => {


    validarFiltrosCaja({
        rutaId,
        fecha
    })


    const response = await solicitudCaja({

        usuarioId,

        sessionId,

        method: 'get',

        url: '/caja/movimientos',

        params: {

            ruta_id: rutaId,

            fecha

        },

        signal

    })


    if (response.status !== 200) {

        throw new Error(
            'Respuesta de movimientos inválida.'
        )

    }


    return validarMovimientosCaja({

        movimientos: response.data,

        rutaId,

        fecha

    })

}


// ==========================================
// REGISTRAR MOVIMIENTO
// ==========================================

export const registrarMovimientoCaja = async ({
    fechaHistorica,
    revision,

    datos,

    usuarioId,

    sessionId

}) => {


    const datosValidados = cajaMovimientoSchema.parse({

        ...datos,

        descripcion: datos.descripcion ?? ''

    })


    const response = await solicitudCaja({

        usuarioId,

        sessionId,

        method: 'post',

        url: '/caja/movimientos',

        data: { ...datosValidados, revision, fecha_historica: fechaHistorica }

    })


    const movimiento = response.data


    if (

        response.status !== 201 ||

        !esIdCajaValido(movimiento?.id) ||

        Number(movimiento.ruta_id) !==
            datosValidados.ruta_id ||

        movimiento.tipo !== datosValidados.tipo

    ) {

        throw new Error(
            'No fue posible confirmar el registro del movimiento.'
        )

    }


    return movimiento

}
import {

    axiosClient,

    validarSesionSolicitud

} from '../../../api/axiosClient'

import {

    esIdCajaValido,

    esFechaCajaValida

} from '../../caja/utils/cajaValidations'

import {

    validarListadoCierres,

    validarCierreRegistrado,

    validarReaperturaRegistrada

} from '../utils/cierreValidations'

import {

    operacionCierreSchema

} from '../schemas/cierreSchema'

import {
    validarAccesoCierres
} from '../utils/permisosCierres'


// ==========================================
// SOLICITUD PROTEGIDA
// ==========================================

// ==========================================
// SOLICITUD PROTEGIDA
// ==========================================

const solicitudCierres = async ({

    usuarioId,

    sessionId,

    accion,

    method,

    url,

    params,

    data,

    signal

}) => {


    // Validar permisos e identidad antes
    // de enviar la solicitud.

    let sesion

    try {

        sesion = validarAccesoCierres(

            {
                usuarioId,
                sessionId
            },

            accion

        )

        validarSesionSolicitud(sesion)

    } catch (error) {

        throw operacionNoEnviada(
            error.message
        )

    }


    // Ejecutar solicitud protegida.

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


    // Verificar que la sesión continúa activa.

    validarSesionSolicitud(sesion)


    // Comprobar que la respuesta corresponde
    // a la sesión que inició la solicitud.

    if (

        response.config?.tokenSolicitud !==
        sesion.token ||

        response.config?.sessionIdSolicitud !==
        sesion.sessionId

    ) {

        throw new Error(
            'La respuesta corresponde a otra sesión.'
        )

    }


    return response

}


// ==========================================
// CONSULTAR CIERRES
// ==========================================

export const obtenerCierres = async ({

    usuarioId,

    sessionId,

    rutaId,

    fecha,

    signal

}) => {


    if (

        rutaId != null &&

        !esIdCajaValido(rutaId)

    ) {

        throw new Error(
            'La ruta seleccionada no es válida.'
        )

    }


    if (

        fecha != null &&

        !esFechaCajaValida(fecha)

    ) {

        throw new Error(
            'La fecha seleccionada no es válida.'
        )

    }


    const params = {}


    if (rutaId != null) {

        params.ruta_id = rutaId

    }


    if (fecha != null) {

        params.fecha = fecha

    }


    const response = await solicitudCierres({

        accion: 'consultar',

        usuarioId,

        sessionId,

        method: 'get',

        url: '/cierres',

        params,

        signal

    })


    if (response.status !== 200) {

        throw new Error(
            'No fue posible consultar los cierres.'
        )

    }


    return validarListadoCierres({

        cierres: response.data,

        rutaId,

        fecha

    })

}


// ==========================================
// ERROR PREVIO AL ENVÍO
// ==========================================

const operacionNoEnviada = mensaje => {

    const error = new Error(mensaje)

    error.operacionNoEnviada = true

    return error

}


// ==========================================
// VERIFICAR CONEXIÓN
// ==========================================

const verificarConexion = () => {

    if (

        typeof navigator !== 'undefined' &&

        navigator.onLine === false

    ) {

        throw operacionNoEnviada(

            'Verifica tu conexión antes de realizar la operación.'

        )

    }

}


// ==========================================
// CERRAR DÍA
// ==========================================

export const cerrarDia = async ({
    revision,

    datos,

    usuarioId,

    sessionId

}) => {


    const datosValidados =
        operacionCierreSchema.parse(datos)


    verificarConexion()


    const response = await solicitudCierres({

        accion: 'cerrar',

        usuarioId,

        sessionId,

        method: 'post',

        url: '/cierres',

        data: { ...datosValidados, revision }

    })


    if (response.status !== 201) {

        throw new Error(
            'No fue posible confirmar el cierre.'
        )

    }


    return validarCierreRegistrado({

        cierre: response.data,

        rutaId: datosValidados.ruta_id,

        fecha: datosValidados.fecha,

        usuarioId

    })

}


// ==========================================
// REABRIR DÍA
// ==========================================

export const reabrirDia = async ({

    datos,

    usuarioId,

    sessionId,

    cierreId

}) => {


    const datosValidados =
        operacionCierreSchema.parse(datos)


    if (!esIdCajaValido(cierreId)) {

        throw operacionNoEnviada(
            'Selecciona un cierre vigente válido.'
        )

    }


    verificarConexion()


    const response = await solicitudCierres({

        accion: 'reabrir',

        usuarioId,

        sessionId,

        method: 'post',

        url: '/cierres/reabrir',

        data: datosValidados

    })


    if (response.status !== 200) {

        throw new Error(
            'No fue posible confirmar la reapertura.'
        )

    }


    return validarReaperturaRegistrada({

        reapertura: response.data,

        rutaId: datosValidados.ruta_id,

        fecha: datosValidados.fecha,

        usuarioId,

        cierreId

    })

}
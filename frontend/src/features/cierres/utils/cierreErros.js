import {
    ZodError
} from 'zod'


// ==========================================
// IDENTIFICAR RESULTADO INCIERTO
// ==========================================

export const esResultadoInciertoCierre = error => {

    if (error instanceof ZodError) {
        return false
    }


    if (error?.operacionNoEnviada === true) {
        return false
    }


    const status = error?.response?.status


    return (

        !status ||

        status === 408 ||

        status >= 500

    )

}


// ==========================================
// OBTENER MENSAJE DE ERROR
// ==========================================

export const obtenerErrorCierre = error => {


    if (error instanceof ZodError) {

        return error.issues[0]?.message ||

            'Los datos de la operación son inválidos.'

    }


    if (error?.operacionNoEnviada === true) {

        return error.message

    }


    const status = error?.response?.status

    const mensaje = error?.response?.data?.message


    if (esResultadoInciertoCierre(error)) {

        return 'No fue posible confirmar el resultado de la operación. Actualiza la jornada y revisa el historial antes de intentarlo nuevamente.'

    }


    if (status === 401) {

        return 'Tu sesión ha expirado. Inicia sesión nuevamente.'

    }


    if (status === 403) {

        return 'No tienes permisos para realizar esta operación.'

    }


    if (status === 404) {

        return mensaje ||

            'No se encontró la ruta o el cierre solicitado.'

    }


    if (status === 409) {

        return mensaje ||

            'El estado de la jornada ha cambiado. Actualiza la información.'

    }


    if (

        typeof mensaje === 'string' &&

        mensaje.trim()

    ) {

        return mensaje

    }


    return 'No fue posible completar la operación.'

}
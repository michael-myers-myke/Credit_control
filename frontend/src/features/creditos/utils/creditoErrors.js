
const MENSAJES_ERROR = {

    400: 'Los datos enviados no son válidos.',

    401: 'Tu sesión ha expirado.',

    403: 'No tienes permisos para realizar esta acción.',

    404: 'No se encontró el recurso solicitado.',

    409: 'La solicitud presenta un conflicto.',

    500: 'Ocurrió un error interno en el servidor.'

}


export const obtenerMensajeErrorCredito = error => {

    const status = error?.response?.status

    const data = error?.response?.data


    // No exponer detalles internos del servidor

    if (status >= 500) {

        return MENSAJES_ERROR[500]

    }


    // Mensajes específicos de autenticación y permisos

    if (status === 401 || status === 403) {

        return MENSAJES_ERROR[status]

    }


    // Compatibilidad con message y msg del backend

    const mensajeBackend = data?.message ?? data?.msg


    if (

        [400, 404, 409].includes(status) &&

        typeof mensajeBackend === 'string' &&

        mensajeBackend.trim() !== ''

    ) {

        return mensajeBackend.trim()

    }


    // Mensaje predeterminado según el código HTTP

    if (MENSAJES_ERROR[status]) {

        return MENSAJES_ERROR[status]

    }


    // Error de conexión

    if (error?.request && !error?.response) {

        return 'No fue posible establecer conexión con el servidor.'

    }


    // Error desconocido

    return 'No fue posible completar la solicitud.'

}



export const clasificarErrorOperacionCredito = error => {

    const status = error?.response?.status


    if (status === 401) {

        return {

            tipo: 'sesion',

            mensaje:
                'Vuelve a iniciar sesión con el mismo usuario para recuperar la operación.'

        }

    }


    if (status === 403 || status === 404) {

        return {

            tipo: 'acceso',

            mensaje:
                'No fue posible verificar el acceso a la operación. La clave se conservará.'

        }

    }


    if (status === 400 || status === 409) {

        return {

            tipo: 'conflicto',

            mensaje:
                'La solicitud presenta un rechazo o conflicto. Verifica la operación antes de realizar otro registro.'

        }

    }


    if (
        !error?.response ||
        status >= 500
    ) {

        return {

            tipo: 'incierto',

            mensaje:
                'No se pudo confirmar el resultado. Conserva la operación y verifica su estado.'

        }

    }


    return {

        tipo: 'desconocido',

        mensaje:
            'No fue posible determinar el estado de la operación.'

    }

}


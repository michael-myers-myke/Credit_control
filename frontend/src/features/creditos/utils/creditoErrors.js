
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

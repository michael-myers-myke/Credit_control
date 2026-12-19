// ==========================================
// IDENTIFICAR RESULTADO INCIERTO
// ==========================================

export const esResultadoInciertoCaja = error => {

    const status = error?.response?.status

    return (

        !status ||

        status === 408 ||

        status >= 500

    )

}


// ==========================================
// MENSAJES DE ERROR
// ==========================================

export const obtenerErrorCaja = error => {

    const status = error?.response?.status

    const mensaje = error?.response?.data?.message

    if (esResultadoInciertoCaja(error)) {

        return 'No fue posible confirmar el registro. Revisa el historial de movimientos antes de intentar nuevamente.'

    }

    if (status === 401) {

        return 'Tu sesión ha expirado. Inicia sesión nuevamente.'

    }

    if (status === 403) {

        return 'No tienes permisos para registrar movimientos de caja.'

    }

    if (status === 404) {

        return 'La ruta seleccionada no está disponible.'

    }

    if (
        typeof mensaje === 'string' &&
        mensaje.trim()
    ) {

        return mensaje

    }

    return 'No fue posible registrar el movimiento.'

}
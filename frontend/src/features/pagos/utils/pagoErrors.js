export const obtenerErrorPago = error => {

    const status = error?.response?.status

    const mensajeServidor =
        error?.response?.data?.message

    if (status === 401) {

        return 'Inicia sesión nuevamente con el mismo usuario para recuperar la operación.'

    }

    if (status === 403 || status === 404) {

        return 'No fue posible acceder a la operación. Verifica tus permisos.'

    }

    if (status === 400 || status === 409) {

        return (
            mensajeServidor ||
            'El servidor rechazó la solicitud. Verifica la operación antes de continuar.'
        )

    }

    if (status >= 500 || error?.isAxiosError) {

        return 'No fue posible confirmar el resultado del pago. La operación se conservará.'

    }

    return (
        error?.message ||
        'No fue posible completar la operación.'
    )

}
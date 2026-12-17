export const METODOS_PAGO = [
    'efectivo',
    'transferencia',
    'otro'
]

export const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const PAGOS_REGISTRO_QA_MODE =
    import.meta.env.DEV &&
    import.meta.env.VITE_PAGOS_REGISTRO_QA === 'true'


export const esIdValido = valor => (
    Number.isInteger(valor) &&
    valor > 0 &&
    valor <= 2147483647
)


export const aCentavos = valor => {

    if (typeof valor !== 'string') return null

    if (!/^\d{1,10}(\.\d{1,2})?$/.test(valor)) {
        return null
    }

    const [entero, decimal = ''] = valor.split('.')

    return (
        BigInt(entero) * 100n +
        BigInt(decimal.padEnd(2, '0'))
    )

}


export const aTexto = centavos => {

    if (typeof centavos !== 'bigint' || centavos < 0n) {
        throw new Error('Importe inválido.')
    }

    return `${centavos / 100n}.${String(
        centavos % 100n
    ).padStart(2, '0')}`

}


export const sonDatosPagoValidos = datos => {

    const monto = aCentavos(datos?.monto)

    return (
        esIdValido(datos?.cuota_id) &&
        monto !== null &&
        monto > 0n &&
        METODOS_PAGO.includes(datos?.metodo_pago)
    )

}


export const coincidenDatosPago = (datos, pago) => {

    if (!sonDatosPagoValidos(datos) || !pago) {
        return false
    }

    const montoPago = aCentavos(pago.monto)

    return (
        montoPago !== null &&
        datos.cuota_id === pago.cuota_id &&
        datos.metodo_pago === pago.metodo_pago &&
        aCentavos(datos.monto) === montoPago
    )

}


export const validarPagoConfirmado = ({
    pago,
    datos,
    usuarioId
}) => {

    if (
        !esIdValido(pago?.id) ||
        !esIdValido(pago?.ruta_id) ||
        pago.cobrador_id !== usuarioId ||
        !coincidenDatosPago(datos, pago)
    ) {
        throw new Error(
            'La respuesta no coincide con la operación original.'
        )
    }

    return pago

}
import { PRODUCCION_ACTIVA } from '../../../config/operaciones'
export const METODOS_PAGO = [
    'efectivo',
    'transferencia',
    'otro'
]

export const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const PAGOS_REGISTRO_QA_MODE =
    PRODUCCION_ACTIVA || (import.meta.env.DEV && import.meta.env.VITE_PAGOS_REGISTRO_QA === 'true')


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

    if (
        typeof centavos !== 'bigint' ||
        centavos < 0n
    ) {
        throw new Error('Importe inválido.')
    }

    return `${centavos / 100n}.${String(
        centavos % 100n
    ).padStart(2, '0')}`

}


// Validación compatible con operaciones históricas.
export const sonDatosPagoValidos = datos => {

    const monto = aCentavos(datos?.monto)

    return (
        esIdValido(datos?.cuota_id) &&
        monto !== null &&
        monto > 0n &&
        METODOS_PAGO.includes(datos?.metodo_pago)
    )

}


// Validación de nuevas operaciones.
export const sonDatosOperacionValidos = datos => {

    if (!sonDatosPagoValidos(datos)) {
        return false
    }

    const saldo = aCentavos(
        datos.saldo_esperado
    )

    const monto = aCentavos(datos.monto)

    return (
        saldo !== null &&
        saldo > 0n &&
        saldo >= monto
    )

}


// Comparación con un pago financiero registrado.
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


// Comparación completa entre operaciones.
export const coincidenDatosOperacion = (
    original,
    actual
) => {

    if (!coincidenDatosPago(original, actual)) {
        return false
    }

    if (
        original.saldo_esperado == null &&
        actual.saldo_esperado == null
    ) {
        return true
    }

    if (
        !sonDatosOperacionValidos(original) ||
        !sonDatosOperacionValidos(actual)
    ) {
        return false
    }

    return (
        aCentavos(original.saldo_esperado) ===
        aCentavos(actual.saldo_esperado)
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


// Validar una operación recuperada desde el servidor.
export const validarOperacionRemota = ({
    operacion,
    original
}) => {

    if (
        !operacion ||
        operacion.usuario_id !== original.usuarioId ||
        operacion.idempotency_key !==
            original.idempotencyKey ||
        !coincidenDatosOperacion(
            original.datos,
            operacion
        )
    ) {

        throw new Error(
            'La operación recuperada no coincide con los datos originales.'
        )

    }

    return operacion

}
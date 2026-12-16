
// Normalizar valores decimales sin perder precisión
const normalizarDecimal = valor => {

    if (
        typeof valor !== 'string' ||
        !/^\d{1,10}(\.\d{1,2})?$/.test(valor)
    ) {

        return null

    }


    const [entero, decimal = ''] =
        valor.split('.')


    return (

        BigInt(entero) * 100n +

        BigInt(decimal.padEnd(2, '0'))

    )

}


// Comparar los datos de una operación pendiente
// con el crédito encontrado en PostgreSQL
export const coincidenDatosOperacion = (
    datos,
    credito
) => {

    if (!datos || !credito) return false


    const montoOriginal =
        normalizarDecimal(datos.monto)

    const montoRegistrado =
        normalizarDecimal(credito.monto)


    const tasaOriginal =
        normalizarDecimal(datos.tasa_interes)

    const tasaRegistrada =
        normalizarDecimal(credito.tasa_interes)


    if (
        montoOriginal === null ||
        montoRegistrado === null ||
        tasaOriginal === null ||
        tasaRegistrada === null
    ) {

        return false

    }


    return (

        datos.cliente_id === credito.cliente_id &&

        montoOriginal === montoRegistrado &&

        tasaOriginal === tasaRegistrada &&

        datos.num_cuotas === credito.num_cuotas &&

        datos.periodicidad === credito.periodicidad &&

        datos.fecha_desembolso ===
            credito.fecha_desembolso

    )

}

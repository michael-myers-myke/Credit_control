// ==========================================
// CONVERTIR VALOR MONETARIO A CENTAVOS
// ==========================================

export const aCentavosCaja = valor => {

    if (valor == null) return null

    const texto = String(valor).trim()

    if (!/^-?\d+(\.\d{1,2})?$/.test(texto)) {
        return null
    }

    const negativo = texto.startsWith('-')

    const [entero, decimal = ''] = texto
        .replace('-', '')
        .split('.')

    const centavos =
        BigInt(entero) * 100n +
        BigInt(decimal.padEnd(2, '0'))

    return negativo
        ? -centavos
        : centavos

}


// ==========================================
// CONVERTIR CENTAVOS A TEXTO MONETARIO
// ==========================================

export const centavosATextoCaja = centavos => {

    if (typeof centavos !== 'bigint') {
        return null
    }

    const negativo = centavos < 0n

    const absoluto = negativo
        ? -centavos
        : centavos

    const entero = absoluto / 100n

    const decimal = (absoluto % 100n)
        .toString()
        .padStart(2, '0')

    return `${negativo ? '-' : ''}${entero}.${decimal}`

}


// ==========================================
// CALCULAR SALDO PROYECTADO
// ==========================================

export const calcularSaldoProyectado = ({
    saldo,
    monto,
    tipo
}) => {

    const saldoCentavos = aCentavosCaja(saldo)

    const montoCentavos = aCentavosCaja(monto)

    if (
        saldoCentavos === null ||
        montoCentavos === null ||
        montoCentavos <= 0n
    ) {
        return null
    }

    if (
        !['base_inicial', 'aporte', 'retiro']
            .includes(tipo)
    ) {
        return null
    }

    const resultado = tipo === 'retiro'

        ? saldoCentavos - montoCentavos

        : saldoCentavos + montoCentavos

    return centavosATextoCaja(resultado)

}
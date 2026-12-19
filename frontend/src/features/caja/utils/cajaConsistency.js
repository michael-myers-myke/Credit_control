import {
    aCentavosCaja
} from './cajaDinero'


// ==========================================
// VALIDAR CONSISTENCIA FINANCIERA
// ==========================================

export const validarConsistenciaCaja = caja => {

    if (!caja?.dia) {

        throw new Error(
            'No existe información financiera suficiente.'
        )

    }


    // Convertir valores a centavos

    const saldoInicial =
        aCentavosCaja(caja.caja_inicial)

    const saldoFinal =
        aCentavosCaja(caja.caja_final)

    const cobrado =
        aCentavosCaja(caja.dia.cobrado)

    const prestado =
        aCentavosCaja(caja.dia.prestado)

    const gastos =
        aCentavosCaja(caja.dia.gastos)

    const movimientos =
        aCentavosCaja(caja.dia.movimientos)

    const neto =
        aCentavosCaja(caja.dia.neto)


    // Verificar valores monetarios

    const valores = [

        saldoInicial,

        saldoFinal,

        cobrado,

        prestado,

        gastos,

        movimientos,

        neto

    ]


    if (valores.some(valor => valor === null)) {

        throw new Error(
            'La caja contiene valores monetarios inválidos.'
        )

    }


    // Verificar neto del día

    const netoCalculado =

        movimientos +

        cobrado -

        prestado -

        gastos


    if (netoCalculado !== neto) {

        throw new Error(
            'El neto del día no coincide con el desglose financiero.'
        )

    }


    // Verificar saldo final

    const saldoCalculado = saldoInicial + neto


    if (saldoCalculado !== saldoFinal) {

        throw new Error(
            'El saldo final no coincide con el saldo inicial y el neto del día.'
        )

    }


    return true

}
import {
    aCentavosCaja
} from '../../caja/utils/cajaDinero'


// ==========================================
// COMPARAR VALORES MONETARIOS
// ==========================================

const montosIguales = (valorA, valorB) => {

    const montoA = aCentavosCaja(valorA)

    const montoB = aCentavosCaja(valorB)

    return (

        montoA !== null &&

        montoB !== null &&

        montoA === montoB

    )

}


// ==========================================
// COMPARAR RESÚMENES FINANCIEROS
// ==========================================

export const coincidenResumenesCaja = (
    anterior,
    actual
) => {


    if (

        !anterior?.dia ||

        !actual?.dia ||

        !anterior?.ruta?.id ||

        !actual?.ruta?.id ||

        !anterior.fecha ||

        !actual.fecha

    ) {

        return false

    }


    // Verificar ruta

    if (

        Number(anterior.ruta.id) !==
        Number(actual.ruta.id)

    ) {

        return false

    }


    // Verificar fecha operativa

    if (anterior.fecha !== actual.fecha) {

        return false

    }


    // Comparar saldo inicial

    if (!montosIguales(

        anterior.caja_inicial,

        actual.caja_inicial

    )) {

        return false

    }


    // Comparar saldo final

    if (!montosIguales(

        anterior.caja_final,

        actual.caja_final

    )) {

        return false

    }


    // Comparar operaciones financieras

    const campos = [

        'cobrado',

        'prestado',

        'gastos',

        'movimientos',

        'neto'

    ]


    return campos.every(campo =>

        montosIguales(

            anterior.dia[campo],

            actual.dia[campo]

        )

    )

}


// ==========================================
// COMPARAR EL CIERRE REGISTRADO
// CON LOS VALORES REVISADOS
// ==========================================

export const coincideCierreRegistrado = (
    caja,
    cierre
) => {

    if (!caja?.dia || !cierre) {

        return false

    }


    return (

        Number(caja.ruta?.id) ===
            Number(cierre.ruta_id) &&

        caja.fecha === cierre.fecha &&

        montosIguales(
            caja.caja_final,
            cierre.caja_final
        ) &&

        montosIguales(
            caja.dia.cobrado,
            cierre.total_cobrado
        ) &&

        montosIguales(
            caja.dia.prestado,
            cierre.total_prestado
        ) &&

        montosIguales(
            caja.dia.gastos,
            cierre.total_gastos
        )

    )

}
import {
    aCentavosCaja
} from './cajaDinero'

import {
    validarConsistenciaCaja
} from './cajaConsistency'


// ==========================================
// VALIDACIÓN DE IDENTIFICADORES
// ==========================================

export const esIdCajaValido = valor => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor))
    ) {
        return false
    }

    const id = Number(valor)

    return (

        Number.isSafeInteger(id) &&

        id > 0

    )

}


// ==========================================
// VALIDACIÓN DE FECHA
// ==========================================

export const esFechaCajaValida = fecha => {

    if (
        typeof fecha !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return false
    }

    const valor = new Date(
        `${fecha}T00:00:00.000Z`
    )

    if (Number.isNaN(valor.getTime())) {
        return false
    }

    return valor.toISOString().slice(0, 10) === fecha

}


// ==========================================
// VALIDACIÓN DE VALORES MONETARIOS
// ==========================================

export const esMontoCajaValido = valor => {

    if (
        !['number', 'string'].includes(typeof valor)
    ) {
        return false
    }

    return aCentavosCaja(valor) !== null

}


// ==========================================
// VALIDACIÓN DEL RESUMEN FINANCIERO
// ==========================================

export const validarResumenCaja = ({
    caja,
    rutaId,
    fecha
}) => {

    if (
        !caja ||
        typeof caja !== 'object' ||
        !caja.ruta ||
        !caja.dia
    ) {

        throw new Error(
            'La respuesta de caja está incompleta.'
        )

    }


    if (

        !esIdCajaValido(caja.ruta.id) ||

        Number(caja.ruta.id) !== Number(rutaId)

    ) {

        throw new Error(
            'La caja no corresponde a la ruta seleccionada.'
        )

    }


    if (

        !esFechaCajaValida(caja.fecha) ||

        caja.fecha !== fecha

    ) {

        throw new Error(
            'La caja no corresponde a la fecha seleccionada.'
        )

    }


    const valoresMonetarios = [

        caja.caja_inicial,

        caja.caja_final,

        caja.dia.cobrado,

        caja.dia.prestado,

        caja.dia.gastos,

        caja.dia.movimientos,

        caja.dia.neto

    ]


    if (!valoresMonetarios.every(esMontoCajaValido)) {

        throw new Error(
            'La respuesta contiene valores monetarios inválidos.'
        )

    }


    // Validar coherencia del resumen financiero

    validarConsistenciaCaja(caja)


    return caja

}


// ==========================================
// VALIDACIÓN DEL HISTORIAL DE MOVIMIENTOS
// ==========================================

export const validarMovimientosCaja = ({
    movimientos,
    rutaId,
    fecha
}) => {

    if (!Array.isArray(movimientos)) {

        throw new Error(
            'La respuesta de movimientos es inválida.'
        )

    }


    const ids = new Set()


    for (const movimiento of movimientos) {

        if (

            !movimiento ||

            !esIdCajaValido(movimiento.id)

        ) {

            throw new Error(
                'Se encontró un movimiento inválido.'
            )

        }


        const id = Number(movimiento.id)


        if (ids.has(id)) {

            throw new Error(
                'Se encontraron movimientos duplicados.'
            )

        }


        ids.add(id)


        if (

            !esIdCajaValido(movimiento.ruta_id) ||

            Number(movimiento.ruta_id) !== Number(rutaId)

        ) {

            throw new Error(
                'Un movimiento pertenece a otra ruta.'
            )

        }


        if (

            !esFechaCajaValida(movimiento.fecha) ||

            movimiento.fecha !== fecha

        ) {

            throw new Error(
                'Un movimiento pertenece a otra fecha.'
            )

        }


        if (

            !esMontoCajaValido(movimiento.monto) ||

            aCentavosCaja(movimiento.monto) <= 0n

        ) {

            throw new Error(
                'Un movimiento contiene un monto inválido.'
            )

        }


        if (

            typeof movimiento.tipo !== 'string' ||

            !movimiento.tipo.trim()

        ) {

            throw new Error(
                'Un movimiento no tiene un tipo válido.'
            )

        }


        if (

            movimiento.descripcion != null &&

            typeof movimiento.descripcion !== 'string'

        ) {

            throw new Error(
                'La descripción del movimiento es inválida.'
            )

        }

    }


    return movimientos

}
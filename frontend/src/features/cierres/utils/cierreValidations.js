import {

    esIdCajaValido,

    esFechaCajaValida,

    esMontoCajaValido

} from '../../caja/utils/cajaValidations'


// ==========================================
// VALIDAR FECHA Y HORA
// ==========================================

export const esFechaHoraCierreValida = valor => {

    if (
        typeof valor !== 'string' ||
        !valor.trim()
    ) {

        return false

    }

    return Number.isFinite(
        Date.parse(valor)
    )

}


// ==========================================
// VALIDAR UN CIERRE
// ==========================================

export const validarCierre = cierre => {

    if (

        !cierre ||

        typeof cierre !== 'object' ||

        Array.isArray(cierre)

    ) {

        throw new Error(
            'El registro de cierre es inválido.'
        )

    }


    if (!esIdCajaValido(cierre.id)) {

        throw new Error(
            'El identificador del cierre es inválido.'
        )

    }


    if (!esIdCajaValido(cierre.ruta_id)) {

        throw new Error(
            'La ruta del cierre es inválida.'
        )

    }


    if (!esFechaCajaValida(cierre.fecha)) {

        throw new Error(
            'La fecha del cierre es inválida.'
        )

    }


    const valoresMonetarios = [

        cierre.caja_final,

        cierre.total_cobrado,

        cierre.total_prestado,

        cierre.total_gastos

    ]


    if (!valoresMonetarios.every(esMontoCajaValido)) {

        throw new Error(
            'El cierre contiene valores monetarios inválidos.'
        )

    }


    if (

        typeof cierre.ruta !== 'string' ||

        !cierre.ruta.trim()

    ) {

        throw new Error(
            'El nombre de la ruta es inválido.'
        )

    }


    if (

        typeof cierre.cerrado_por !== 'string' ||

        !cierre.cerrado_por.trim()

    ) {

        throw new Error(
            'El responsable del cierre es inválido.'
        )

    }


    if (

        !esFechaHoraCierreValida(
            cierre.cerrado_en
        )

    ) {

        throw new Error(
            'La fecha de registro del cierre es inválida.'
        )

    }


    if (

        cierre.reabierto_en !== null &&

        !esFechaHoraCierreValida(
            cierre.reabierto_en
        )

    ) {

        throw new Error(
            'La fecha de reapertura es inválida.'
        )

    }


    return cierre

}


// ==========================================
// VALIDAR LISTADO DE CIERRES
// ==========================================

export const validarListadoCierres = ({

    cierres,

    rutaId,

    fecha

}) => {

    if (!Array.isArray(cierres)) {

        throw new Error(
            'La respuesta de cierres es inválida.'
        )

    }


    const ids = new Set()

    const vigentes = new Set()


    for (const cierre of cierres) {


        validarCierre(cierre)


        const id = Number(cierre.id)


        if (ids.has(id)) {

            throw new Error(
                'Se encontraron registros de cierre duplicados.'
            )

        }


        ids.add(id)


        if (

            rutaId != null &&

            Number(cierre.ruta_id) !== Number(rutaId)

        ) {

            throw new Error(
                'Un cierre pertenece a otra ruta.'
            )

        }


        if (

            fecha != null &&

            cierre.fecha !== fecha

        ) {

            throw new Error(
                'Un cierre pertenece a otra fecha.'
            )

        }


        if (cierre.reabierto_en === null) {

            const clave =
                `${Number(cierre.ruta_id)}-${cierre.fecha}`


            if (vigentes.has(clave)) {

                throw new Error(
                    'Existe más de un cierre vigente para la misma ruta y fecha.'
                )

            }


            vigentes.add(clave)

        }

    }


    return cierres

}


// ==========================================
// VALIDAR RESPUESTA DE OPERACIÓN
// ==========================================

const validarRespuestaOperacion = ({

    registro,

    rutaId,

    fecha

}) => {

    if (

        !registro ||

        typeof registro !== 'object' ||

        Array.isArray(registro)

    ) {

        throw new Error(
            'La respuesta de la operación es inválida.'
        )

    }


    if (!esIdCajaValido(registro.id)) {

        throw new Error(
            'El identificador del cierre es inválido.'
        )

    }


    if (

        !esIdCajaValido(registro.ruta_id) ||

        Number(registro.ruta_id) !== Number(rutaId)

    ) {

        throw new Error(
            'La operación corresponde a otra ruta.'
        )

    }


    if (

        !esFechaCajaValida(registro.fecha) ||

        registro.fecha !== fecha

    ) {

        throw new Error(
            'La operación corresponde a otra fecha.'
        )

    }

}


// ==========================================
// VALIDAR CIERRE REGISTRADO
// ==========================================

export const validarCierreRegistrado = ({

    cierre,

    rutaId,

    fecha,

    usuarioId

}) => {


    validarRespuestaOperacion({

        registro: cierre,

        rutaId,

        fecha

    })


    const valoresMonetarios = [

        cierre.caja_final,

        cierre.total_cobrado,

        cierre.total_prestado,

        cierre.total_gastos

    ]


    if (!valoresMonetarios.every(esMontoCajaValido)) {

        throw new Error(
            'El cierre contiene valores financieros inválidos.'
        )

    }


    if (

        !esIdCajaValido(cierre.cerrado_por) ||

        Number(cierre.cerrado_por) !== Number(usuarioId)

    ) {

        throw new Error(
            'El cierre corresponde a otro usuario.'
        )

    }


    if (!esFechaHoraCierreValida(cierre.cerrado_en)) {

        throw new Error(
            'La fecha de registro del cierre es inválida.'
        )

    }


    return cierre

}


// ==========================================
// VALIDAR REAPERTURA REGISTRADA
// ==========================================

export const validarReaperturaRegistrada = ({

    reapertura,

    rutaId,

    fecha,

    usuarioId,

    cierreId

}) => {


    validarRespuestaOperacion({

        registro: reapertura,

        rutaId,

        fecha

    })


    if (

        !esIdCajaValido(cierreId) ||

        Number(reapertura.id) !== Number(cierreId)

    ) {

        throw new Error(
            'La reapertura corresponde a otro cierre.'
        )

    }


    if (

        !esIdCajaValido(reapertura.reabierto_por) ||

        Number(reapertura.reabierto_por) !==
            Number(usuarioId)

    ) {

        throw new Error(
            'La reapertura corresponde a otro usuario.'
        )

    }


    if (

        !esFechaHoraCierreValida(
            reapertura.reabierto_en
        )

    ) {

        throw new Error(
            'La fecha de reapertura es inválida.'
        )

    }


    return reapertura

}
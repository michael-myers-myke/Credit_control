import {

    ESTADOS_CIERRE,

    obtenerCierreVigente

} from './cierreConfig'

import {

    esIdCajaValido,

    esFechaCajaValida

} from '../../caja/utils/cajaValidations'

import {

    obtenerFechaColombia

} from '../../caja/utils/cajaConfig'


// ==========================================
// PERMISOS POR ROL
// ==========================================

export const puedeCerrarPorRol = rol => {

    return [

        'admin',

        'cobrador'

    ].includes(rol)

}


export const puedeReabrirPorRol = rol => {

    return rol === 'admin'

}


// ==========================================
// VALIDAR FECHA DE OPERACIÓN
// ==========================================

export const esFechaOperacionValida = fecha => {

    return (

        esFechaCajaValida(fecha) &&

        fecha <= obtenerFechaColombia()

    )

}


// ==========================================
// DETERMINAR SI LA JORNADA PUEDE CERRARSE
// ==========================================

export const puedeCerrarJornada = ({

    rol,

    estado,

    fecha,

    rutaId

}) => {

    return Boolean(

        puedeCerrarPorRol(rol) &&

        esIdCajaValido(rutaId) &&

        esFechaOperacionValida(fecha) &&

        (

            estado === ESTADOS_CIERRE.ABIERTO ||

            estado === ESTADOS_CIERRE.REABIERTO

        )

    )

}


// ==========================================
// BUSCAR CIERRE POSTERIOR VIGENTE
// ==========================================

export const obtenerCierrePosteriorVigente = ({

    cierres = [],

    rutaId,

    fecha

}) => {


    if (

        !Array.isArray(cierres) ||

        !esIdCajaValido(rutaId) ||

        !esFechaCajaValida(fecha)

    ) {

        return null

    }


    const posteriores = cierres.filter(cierre =>

        Number(cierre.ruta_id) === Number(rutaId) &&

        cierre.reabierto_en === null &&

        cierre.fecha > fecha

    )


    if (!posteriores.length) {

        return null

    }


    // Obtener el cierre vigente más reciente

    return posteriores.reduce(

        (reciente, cierre) =>

            cierre.fecha > reciente.fecha

                ? cierre

                : reciente

    )

}


// ==========================================
// EVALUAR REAPERTURA
// ==========================================

export const evaluarReapertura = ({

    rol,

    cierre,

    cierres

}) => {


    // Verificar permisos

    if (!puedeReabrirPorRol(rol)) {

        return {

            permitido: false,

            motivo: 'SIN_PERMISO',

            mensaje:
                'Solo un administrador puede reabrir una jornada.'

        }

    }


    // Verificar registro seleccionado

    if (

        !cierre ||

        !esIdCajaValido(cierre.id) ||

        !esIdCajaValido(cierre.ruta_id) ||

        !esFechaOperacionValida(cierre.fecha)

    ) {

        return {

            permitido: false,

            motivo: 'CIERRE_INVALIDO',

            mensaje:
                'El cierre seleccionado no es válido.'

        }

    }


    // Verificar historial disponible

    if (!Array.isArray(cierres)) {

        return {

            permitido: false,

            motivo: 'HISTORIAL_NO_DISPONIBLE',

            mensaje:
                'No fue posible verificar el historial de cierres.'

        }

    }


    // Verificar si ya fue reabierto

    if (cierre.reabierto_en !== null) {

        return {

            permitido: false,

            motivo: 'YA_REABIERTO',

            mensaje:
                'Este cierre ya fue reabierto.'

        }

    }


    // Obtener registros de la misma jornada

    const registrosJornada = cierres.filter(

        registro =>

            Number(registro.ruta_id) ===
                Number(cierre.ruta_id) &&

            registro.fecha === cierre.fecha

    )


    const vigente = obtenerCierreVigente(
        registrosJornada
    )


    // Verificar que continúa siendo el mismo cierre

    if (

        !vigente ||

        Number(vigente.id) !== Number(cierre.id)

    ) {

        return {

            permitido: false,

            motivo: 'CIERRE_NO_VIGENTE',

            mensaje:
                'El cierre seleccionado ya no se encuentra vigente.'

        }

    }


    // Verificar cierres posteriores

    const posterior = obtenerCierrePosteriorVigente({

        cierres,

        rutaId: cierre.ruta_id,

        fecha: cierre.fecha

    })


    if (posterior) {

        return {

            permitido: false,

            motivo: 'CIERRE_POSTERIOR',

            mensaje:
                'Existen cierres posteriores vigentes para esta ruta.',

            cierrePosterior: posterior

        }

    }


    // Operación permitida

    return {

        permitido: true,

        motivo: null,

        mensaje: null

    }

}
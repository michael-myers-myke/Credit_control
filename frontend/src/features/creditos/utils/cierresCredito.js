import {
    buscarBloqueo
} from '../../cierres/utils/bloqueoContable'

import {
    obtenerFechaColombia
} from '../../caja/utils/cajaConfig'


// ==========================================
// FECHA CONTABLE DE ANULACIÓN
// ==========================================

export function fechaAnulacion(tipo, desembolso) {

    if (tipo === 'error_registro') {
        return desembolso
    }

    if (tipo === 'devolucion_completa') {
        return obtenerFechaColombia()
    }

    return null

}


// ==========================================
// VALIDACIÓN FINAL DE CIERRES
// ==========================================

export async function validarCierreCredito(
    bloqueo,
    rutaId,
    fecha,
    tipo
) {

    if (!bloqueo.permitido) {

        throw new Error(
            'Verifica los cierres antes de continuar.'
        )

    }


    let respuesta

    try {

        respuesta = await bloqueo.refetch({
            throwOnError: true
        })

        if (
            !respuesta?.isSuccess ||
            respuesta.fetchStatus !== 'idle'
        ) {

            throw new Error()

        }

    } catch {

        throw new Error(
            'No se pudieron consultar los cierres. Intenta nuevamente.'
        )

    }


    // Evitar confirmar una devolución si cambió el día
    // mientras se realizaba la consulta.

    if (
        tipo === 'devolucion_completa' &&
        fecha !== obtenerFechaColombia()
    ) {

        throw new Error(
            'Cambió el día en Colombia. Revisa la fecha y vuelve a confirmar.'
        )

    }


    const cierre = buscarBloqueo({

        cierres: respuesta.data,

        rutaId,

        fecha,

        alcance: 'desde'

    })


    if (cierre) {

        throw new Error(
            `Hay un cierre vigente del ${cierre.fecha}.`
        )

    }

}
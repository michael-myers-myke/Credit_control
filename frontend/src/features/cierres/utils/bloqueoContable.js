import {

    esFechaCajaValida,

    esIdCajaValido

} from '../../caja/utils/cajaValidations'


// ==========================================
// BUSCAR BLOQUEO CONTABLE
// ==========================================

export function buscarBloqueo({

    cierres,

    rutaId,

    fecha,

    alcance

}) {


    // Verificar disponibilidad de información

    if (

        !Array.isArray(cierres) ||

        !esIdCajaValido(rutaId) ||

        !esFechaCajaValida(fecha) ||

        !['dia', 'desde'].includes(alcance)

    ) {

        throw new Error(
            'No se pudo verificar la jornada.'
        )

    }


    // Buscar cierre vigente aplicable

    return cierres.find(cierre =>

        Number(cierre.ruta_id) === Number(rutaId) &&

        cierre.reabierto_en === null &&

        (

            alcance === 'dia'

                ? cierre.fecha === fecha

                : cierre.fecha >= fecha

        )

    ) ?? null

}
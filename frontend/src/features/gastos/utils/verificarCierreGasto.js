import {
    buscarBloqueo
} from '../../cierres/utils/bloqueoContable'

import {
    hoyColombia
} from './gastoConfig'


// ==========================================
// VERIFICACIÓN CONTABLE DE GASTOS
// ==========================================

export async function verificarCierresGasto({

    tipo,

    rutaId,

    fecha,

    refetch

}) {


    // Validar tipo de operación y conexión

    if (

        !['registro', 'anulacion'].includes(tipo) ||

        navigator.onLine === false

    ) {

        return 'SIN_DATOS'

    }


    // El registro utiliza la fecha actual.
    // La anulación utiliza la fecha original.

    const cambioFecha = () =>

        tipo === 'registro' &&

        fecha !== hoyColombia()


    if (cambioFecha()) {

        return 'CAMBIO_FECHA'

    }


    try {


        // Consultar el historial actualizado

        const resultado = await refetch({

            throwOnError: true

        })


        // Verificar nuevamente la fecha

        if (cambioFecha()) {

            return 'CAMBIO_FECHA'

        }


        if (

            !resultado.isSuccess ||

            resultado.fetchStatus !== 'idle'

        ) {

            return 'SIN_DATOS'

        }


        // Buscar cierres vigentes desde
        // la fecha afectada por la operación

        const cierre = buscarBloqueo({

            cierres: resultado.data,

            rutaId,

            fecha,

            alcance: 'desde'

        })


        return cierre

            ? 'BLOQUEADO'

            : 'PERMITIDO'


    } catch {

        return 'SIN_DATOS'

    }

}
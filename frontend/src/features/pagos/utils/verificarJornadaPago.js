import {
    buscarBloqueo
} from '../../cierres/utils/bloqueoContable'

import {
    obtenerFechaColombia
} from '../../caja/utils/cajaConfig'


// ==========================================
// VERIFICAR JORNADA DE PAGO
// ==========================================

export async function verificarJornadaPago({

    rutaId,

    fecha,

    refetch

}) {


    // Verificar cambio de fecha

    if (fecha !== obtenerFechaColombia()) {

        return 'CAMBIO_FECHA'

    }


    // Verificar conexión

    if (navigator.onLine === false) {

        return 'SIN_DATOS'

    }


    try {


        // Consultar el estado actualizado

        const resultado = await refetch({

            throwOnError: true

        })


        // Verificar nuevamente la fecha

        if (fecha !== obtenerFechaColombia()) {

            return 'CAMBIO_FECHA'

        }


        // Verificar disponibilidad de la consulta

        if (

            !resultado.isSuccess ||

            resultado.fetchStatus !== 'idle'

        ) {

            return 'SIN_DATOS'

        }


        // Buscar cierre vigente

        const cierre = buscarBloqueo({

            cierres: resultado.data,

            rutaId,

            fecha,

            alcance: 'dia'

        })


        return cierre

            ? 'CERRADA'

            : 'ABIERTA'


    } catch {

        return 'SIN_DATOS'

    }

}
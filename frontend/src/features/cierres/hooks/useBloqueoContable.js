import {

    useCierres,

    useCierresJornada

} from './useCierres'

import {

    buscarBloqueo

} from '../utils/bloqueoContable'

import {

    esIdCajaValido,

    esFechaCajaValida

} from '../../caja/utils/cajaValidations'


// ==========================================
// CONSULTAR BLOQUEO CONTABLE
// ==========================================

export const useBloqueoContable = ({

    usuarioId,

    sessionId,

    rutaId,

    fecha,

    alcance = 'dia',

    enabled = true

}) => {


    // ==========================================
    // VALIDACIÓN DE PARÁMETROS
    // ==========================================

    const habilitado = Boolean(

        enabled &&

        esIdCajaValido(usuarioId) &&

        sessionId &&

        esIdCajaValido(rutaId) &&

        esFechaCajaValida(fecha) &&

        ['dia', 'desde'].includes(alcance)

    )


    // ==========================================
    // CONSULTA DE JORNADA ESPECÍFICA
    // ==========================================

    const jornada = useCierresJornada({

        usuarioId,

        sessionId,

        rutaId,

        fecha,

        enabled:

            habilitado &&

            alcance === 'dia'

    })


    // ==========================================
    // CONSULTA DE HISTORIAL COMPLETO
    // ==========================================

    const historial = useCierres({

        usuarioId,

        sessionId,

        rutaId,

        enabled:

            habilitado &&

            alcance === 'desde'

    })


    // Seleccionar la consulta correspondiente

    const consulta = alcance === 'desde'

        ? historial

        : jornada


    // ==========================================
    // ESTADO DE LA INFORMACIÓN
    // ==========================================

    const disponible = Boolean(

        habilitado &&

        consulta.isSuccess &&

        Array.isArray(consulta.data)

    )


    const cierreBloqueante = disponible

        ? buscarBloqueo({

            cierres: consulta.data,

            rutaId,

            fecha,

            alcance

        })

        : null


    const bloqueado = Boolean(
        cierreBloqueante
    )


    const verificando = Boolean(

        habilitado &&

        (

            consulta.isPending ||

            consulta.isFetching ||

            consulta.fetchStatus === 'paused'

        )

    )


    const permitido = Boolean(

        disponible &&

        !bloqueado &&

        !verificando &&

        consulta.fetchStatus === 'idle'

    )


    // ==========================================
    // RESULTADO
    // ==========================================

    return {

        disponible,

        bloqueado,

        permitido,

        verificando,

        cierreBloqueante,

        isError:
            habilitado && consulta.isError,

        error: consulta.error,

        refetch: consulta.refetch

    }

}
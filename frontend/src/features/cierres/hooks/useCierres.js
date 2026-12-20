import {
    useQuery
} from '@tanstack/react-query'

import {
    obtenerCierres
} from '../api/cierresApi'

import {

    esIdCajaValido,

    esFechaCajaValida

} from '../../caja/utils/cajaValidations'


// ==========================================
// HISTORIAL DE CIERRES
// ==========================================

export const useCierres = ({

    usuarioId,

    sessionId,

    rutaId,

    enabled = true

}) => {

    return useQuery({

        queryKey: [

            'cierres',

            'historial',

            usuarioId,

            sessionId,

            rutaId

        ],

        queryFn: ({ signal }) =>

            obtenerCierres({

                usuarioId,

                sessionId,

                rutaId,

                signal

            }),

        enabled: Boolean(

            enabled &&

            esIdCajaValido(usuarioId) &&

            sessionId &&

            esIdCajaValido(rutaId)

        ),

        staleTime: 0,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,

        refetchOnMount: true,

        retry: false

    })

}


// ==========================================
// CIERRES DE UNA JORNADA
// ==========================================

export const useCierresJornada = ({

    usuarioId,

    sessionId,

    rutaId,

    fecha,

    enabled = true

}) => {

    return useQuery({

        queryKey: [

            'cierres',

            'jornada',

            usuarioId,

            sessionId,

            rutaId,

            fecha

        ],

        queryFn: ({ signal }) =>

            obtenerCierres({

                usuarioId,

                sessionId,

                rutaId,

                fecha,

                signal

            }),

        enabled: Boolean(

            enabled &&

            esIdCajaValido(usuarioId) &&

            sessionId &&

            esIdCajaValido(rutaId) &&

            esFechaCajaValida(fecha)

        ),

        staleTime: 0,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,

        refetchOnMount: true,

        retry: false

    })

}
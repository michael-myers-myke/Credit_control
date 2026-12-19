import { useQuery } from '@tanstack/react-query'

import {
    obtenerCaja,
    obtenerMovimientosCaja,
    obtenerRutasCaja
} from '../api/cajaApi'


// Consultar rutas disponibles

export const useRutasCaja = ({
    usuarioId,
    sessionId,
    enabled = true
}) => {

    return useQuery({

        queryKey: [
            'caja',
            'rutas',
            usuarioId,
            sessionId
        ],

        queryFn: ({ signal }) =>
            obtenerRutasCaja({
                usuarioId,
                sessionId,
                signal
            }),

        enabled: Boolean(
            enabled &&
            usuarioId &&
            sessionId
        ),

        staleTime: 1000 * 60,

        retry: false

    })

}


// Consultar resumen financiero

export const useCaja = ({
    rutaId,
    fecha,
    usuarioId,
    sessionId,
    enabled = true
}) => {

    return useQuery({

        queryKey: [
            'caja',
            'resumen',
            usuarioId,
            sessionId,
            rutaId,
            fecha
        ],

        queryFn: ({ signal }) =>
            obtenerCaja({
                rutaId,
                fecha,
                usuarioId,
                sessionId,
                signal
            }),

        enabled: Boolean(
            enabled &&
            rutaId &&
            fecha &&
            usuarioId &&
            sessionId
        ),

        staleTime: 0,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,

        refetchOnMount: true,

        retry: false

    })

}


// Consultar movimientos

export const useMovimientosCaja = ({

    rutaId,

    fecha,

    usuarioId,

    sessionId,

    enabled = true

}) => {

    return useQuery({

        queryKey: [

            'caja',

            'movimientos',

            usuarioId,

            sessionId,

            rutaId,

            fecha

        ],

        queryFn: ({ signal }) =>

            obtenerMovimientosCaja({

                rutaId,

                fecha,

                usuarioId,

                sessionId,

                signal

            }),

        enabled: Boolean(

            enabled &&

            rutaId &&

            fecha &&

            usuarioId &&

            sessionId

        ),

        staleTime: 0,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,

        refetchOnMount: true,

        retry: false

    })

}
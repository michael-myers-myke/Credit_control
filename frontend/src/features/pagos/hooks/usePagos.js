import { useQuery } from '@tanstack/react-query'

import {
    obtenerPagos,
    obtenerCuotasPendientes,
    obtenerResumenPagos,
    obtenerPagosPorCredito,
    obtenerOperacionesRevision
} from '../api/pagosApi'


export const PAGOS_QUERY_KEYS = {

    all: ['pagos'],

    historial: ['pagos', 'historial'],

    pendientes: ['pagos', 'cuotas-pendientes'],

    resumen: ['pagos', 'resumen'],

    credito: id => ['pagos', 'credito', id],

    revision: administradorId => [
        'pagos',
        'operaciones-revision',
        administradorId
    ],

}


// Historial general
export const usePagos = ({ enabled = true } = {}) => {

    return useQuery({

        queryKey: PAGOS_QUERY_KEYS.historial,

        queryFn: obtenerPagos,

        enabled

    })

}


// La medianoche de Bogotá corresponde a las 05:00 UTC.
const hastaMedianocheColombia = () => {
    const ahora = Date.now()
    const corte = new Date(ahora)
    corte.setUTCHours(5, 0, 0, 0)
    if (corte.getTime() <= ahora) corte.setUTCDate(corte.getUTCDate() + 1)
    return corte.getTime() - ahora + 1000
}

// Cuotas pendientes
export const useCuotasPendientes = ({
    enabled = true
} = {}) => {

    return useQuery({

        queryKey: PAGOS_QUERY_KEYS.pendientes,

        queryFn: obtenerCuotasPendientes,
        refetchInterval: hastaMedianocheColombia,

        enabled

    })

}


// Indicadores
export const useResumenPagos = ({
    enabled = true
} = {}) => {

    return useQuery({

        queryKey: PAGOS_QUERY_KEYS.resumen,

        queryFn: obtenerResumenPagos,
        refetchInterval: hastaMedianocheColombia,

        enabled

    })

}


// Historial por crédito
export const usePagosPorCredito = (
    creditoId,
    { enabled = true } = {}
) => {

    return useQuery({

        queryKey: PAGOS_QUERY_KEYS.credito(creditoId),

        queryFn: ({ signal }) => obtenerPagosPorCredito({
            creditoId,
            signal
        }),

        enabled:
            enabled &&
            Number.isInteger(creditoId) &&
            creditoId > 0 &&
            creditoId <= 2147483647

    })

}


export const useOperacionesRevision = ({
    administradorId,
    enabled = false
}) => {

    return useQuery({

        queryKey:
            PAGOS_QUERY_KEYS.revision(administradorId),

        queryFn: ({ signal }) =>
            obtenerOperacionesRevision({

                administradorId,
                signal

            }),

        enabled:
            enabled &&
            Number.isInteger(administradorId) &&
            administradorId > 0,

        staleTime: 0,

        retry: false

    })

}
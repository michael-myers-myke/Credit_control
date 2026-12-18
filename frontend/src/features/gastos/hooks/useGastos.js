import { useQuery } from '@tanstack/react-query'
import { obtenerGastos, obtenerRutasGastos, obtenerRevisionGastos } from '../api/gastosApi'
import { esIdValido } from '../utils/gastoConfig'

export const GASTOS_QUERY_KEYS = {
    all: ['gastos'],
    historial: (id, sesion) => ['gastos', 'historial', id, sesion],
    rutas: (id, sesion) => ['gastos', 'rutas', id, sesion],
    revision: (id, sesion) => ['gastos', 'revision', id, sesion]
}
export const useGastos = ({ usuarioId, sessionId, enabled = true }) => useQuery({
    queryKey: GASTOS_QUERY_KEYS.historial(usuarioId, sessionId),
    queryFn: ({ signal }) => obtenerGastos({ usuarioId, signal }),
    enabled: enabled && esIdValido(usuarioId) && Boolean(sessionId), staleTime: 0
})
export const useRutasGastos = ({ usuarioId, sessionId, enabled = true }) => useQuery({
    queryKey: GASTOS_QUERY_KEYS.rutas(usuarioId, sessionId),
    queryFn: ({ signal }) => obtenerRutasGastos({ usuarioId, signal }),
    enabled: enabled && esIdValido(usuarioId) && Boolean(sessionId), staleTime: 0
})
export const useRevisionGastos = ({ usuarioId, sessionId, enabled = false }) => useQuery({
    queryKey: GASTOS_QUERY_KEYS.revision(usuarioId, sessionId),
    queryFn: ({ signal }) => obtenerRevisionGastos({ usuarioId, signal }),
    enabled: enabled && esIdValido(usuarioId) && Boolean(sessionId), staleTime: 0, retry: false
})

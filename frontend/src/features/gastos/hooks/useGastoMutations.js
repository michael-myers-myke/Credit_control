import { useMutation, useQueryClient } from '@tanstack/react-query'
import { registrarGasto, verificarOperacionGasto, anularGasto, descartarOperacionGasto } from '../api/gastosApi'

export const useRegistrarGasto = () => useMutation({ mutationFn: registrarGasto, retry: false, networkMode: 'always', gcTime: 0 })
export const useVerificarGasto = () => useMutation({ mutationFn: verificarOperacionGasto, retry: false, networkMode: 'always', gcTime: 0 })
export const useAnularGasto = () => useMutation({ mutationFn: anularGasto, retry: false, networkMode: 'always', gcTime: 0 })
export const useDescartarGasto = () => useMutation({ mutationFn: descartarOperacionGasto, retry: false, networkMode: 'always', gcTime: 0 })
export const useInvalidarGastos = () => {
    const qc = useQueryClient()
    return () => Promise.all(['gastos', 'caja', 'cierres'].map(key =>
        qc.invalidateQueries({ queryKey: [key] })
    ))
}

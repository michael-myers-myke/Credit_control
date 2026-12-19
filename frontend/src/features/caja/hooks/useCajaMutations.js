import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import {
    registrarMovimientoCaja
} from '../api/cajaApi'


// ==========================================
// INVALIDACIÓN DE CONSULTAS
// ==========================================

export const useInvalidarCaja = () => {

    const queryClient = useQueryClient()


    const invalidarCaja = async () => {

        await Promise.all([

            queryClient.invalidateQueries({
                queryKey: ['caja']
            }),

            queryClient.invalidateQueries({
                queryKey: ['cierres']
            })

        ])

    }


    return invalidarCaja

}


// ==========================================
// REGISTRAR MOVIMIENTO
// ==========================================

export const useRegistrarMovimientoCaja = () => {

    const invalidarCaja = useInvalidarCaja()


    return useMutation({

        mutationFn: registrarMovimientoCaja,


        // Evitar reintentos automáticos

        retry: false,


        // Evitar operaciones en espera sin conexión

        networkMode: 'always',


        // Liberar datos cuando la mutación quede inactiva

        gcTime: 0,


        // Actualizar información al finalizar

        onSettled: async () => {

            await invalidarCaja()

        }

    })

}
import {

    useMutation,

    useQueryClient

} from '@tanstack/react-query'

import {

    cerrarDia,

    reabrirDia

} from '../api/cierresApi'


// ==========================================
// INVALIDACIÓN DE CONSULTAS
// ==========================================

export const useInvalidarCierres = () => {

    const queryClient = useQueryClient()


    const invalidarCierres = async () => {

        await Promise.allSettled([

            queryClient.invalidateQueries({

                queryKey: ['cierres']

            }),

            queryClient.invalidateQueries({

                queryKey: ['caja']

            }),

            queryClient.invalidateQueries({

                queryKey: ['pagos']

            }),

            queryClient.invalidateQueries({

                queryKey: ['gastos']

            }),

            queryClient.invalidateQueries({

                queryKey: ['creditos']

            })

        ])

    }


    return invalidarCierres

}


// ==========================================
// MUTACIÓN DE CIERRE
// ==========================================

export const useCerrarDia = () => {

    const invalidarCierres =
        useInvalidarCierres()


    return useMutation({

        mutationKey: [

            'cierres',

            'cerrar'

        ],

        mutationFn: cerrarDia,

        retry: false,

        networkMode: 'always',

        gcTime: 0,

        onSettled: async () => {

            await invalidarCierres()

        }

    })

}


// ==========================================
// MUTACIÓN DE REAPERTURA
// ==========================================

export const useReabrirDia = () => {

    const invalidarCierres =
        useInvalidarCierres()


    return useMutation({

        mutationKey: [

            'cierres',

            'reabrir'

        ],

        mutationFn: reabrirDia,

        retry: false,

        networkMode: 'always',

        gcTime: 0,

        onSettled: async () => {

            await invalidarCierres()

        }

    })

}
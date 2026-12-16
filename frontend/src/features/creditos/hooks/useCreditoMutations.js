
import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import { toast } from 'sonner'

import {
    simularRegistroCredito
} from '../mocks/creditoRegistroMocks'

import {
    obtenerMensajeErrorCredito
} from '../utils/creditoErrors'

import {
    registrarCreditoQA
} from '../api/creditoRegistroQaApi'

import {
    obtenerVistaPreviaCredito
} from '../api/creditosApi'


export const CREDITOS_QA_QUERY_KEY = [
    'creditos-qa'
]


import {
    verificarOperacionCredito
} from '../api/creditosApi'

// Mutación exclusiva de demostración
export const useCrearCreditoSimulado = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationKey: ['creditos-qa', 'crear'],

        mutationFn: simularRegistroCredito,

        retry: false,

        onSuccess: async () => {

            await queryClient.invalidateQueries({

                queryKey: CREDITOS_QA_QUERY_KEY,

                exact: true

            })

            toast.success(

                'Simulación completada correctamente.',

                {

                    description:
                        'No se modificó la base de datos.'

                }

            )

        },

        onError: error => {

            toast.error(

                'No fue posible completar la prueba.',

                {

                    description:
                        obtenerMensajeErrorCredito(error)

                }

            )

        }

    })

}


// Solicitar vista previa al backend
export const useVistaPreviaCredito = () => {

    return useMutation({

        mutationKey: [
            'creditos',
            'vista-previa'
        ],

        mutationFn: obtenerVistaPreviaCredito,

        retry: false,

        gcTime: 0

    })

}


// Registro persistente con idempotencia en QA
// Registro persistente con idempotencia en QA
export const useRegistrarCreditoQA = () => {

    return useMutation({

        mutationKey: [
            'creditos-qa',
            'registro-http'
        ],

        mutationFn: registrarCreditoQA,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}



export const useVerificarOperacionCredito = () => {

    return useMutation({

        mutationKey: [
            'creditos-qa',
            'verificar-operacion'
        ],

        mutationFn: verificarOperacionCredito,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}


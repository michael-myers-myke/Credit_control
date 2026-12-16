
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
    obtenerVistaPreviaCredito,
    verificarOperacionCredito,
    anularCredito
} from '../api/creditosApi'


export const CREDITOS_QA_QUERY_KEY = [
    'creditos-qa'
]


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


// Solicitar vista previa
export const useVistaPreviaCredito = () => {

    return useMutation({

        mutationKey: [
            'creditos',
            'vista-previa'
        ],

        mutationFn: obtenerVistaPreviaCredito,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}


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


// Verificar una operación pendiente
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


// Anulación administrativa de créditos
export const useAnularCredito = () => {

    return useMutation({

        mutationKey: [
            'creditos',
            'anular'
        ],

        mutationFn: anularCredito,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}

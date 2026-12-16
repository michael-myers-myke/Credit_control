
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


export const CREDITOS_QA_QUERY_KEY = [
    'creditos-qa'
]


export const useCrearCreditoSimulado = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationKey: ['creditos-qa', 'crear'],

        mutationFn: simularRegistroCredito,

        retry: false,


        // Respuesta exitosa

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


        // Respuesta de error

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

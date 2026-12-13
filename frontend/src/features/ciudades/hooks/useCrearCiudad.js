
import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import { crearCiudad } from '../api/ciudadesApi'


export const useCrearCiudad = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: crearCiudad,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['ciudades']
            })

        }

    })

}

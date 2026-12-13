
import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import { actualizarCiudad } from '../api/ciudadesApi'


export const useActualizarCiudad = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: actualizarCiudad,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['ciudades']
            })

        }

    })

}

import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import {
    cambiarEstadoUsuario
} from '../api/usuariosApi'

export const useCambiarEstadoUsuario = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: cambiarEstadoUsuario,

        retry: false,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['usuarios']
            })

        }

    })

}
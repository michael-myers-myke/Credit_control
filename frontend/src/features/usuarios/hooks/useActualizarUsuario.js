import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'


import { actualizarUsuario } from '../api/usuariosApi'

export const useActualizarUsuario = () => {

    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: actualizarUsuario,

        onSuccess: () => {
            
            return queryClient.invalidateQueries({
                queryKey:['usuarios']
            })
        }
    })
}
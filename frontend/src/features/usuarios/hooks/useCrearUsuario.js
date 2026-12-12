import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import { crearUsuario } from '../api/usuariosApi'


export const useCrearUsuario = () => {
    
    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: crearUsuario,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey:['usuarios']
            })
        }
    })
}
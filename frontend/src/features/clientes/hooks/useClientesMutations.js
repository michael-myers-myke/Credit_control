
import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import {
    crearCliente,
    cambiarEstadoCliente,
    actualizarCliente
} from '../api/clientesApi'


// Crear un cliente
export const useCrearCliente = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: crearCliente,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['clientes']
            })

        }

    })

}


// Actualizar un cliente
export const useActualizarCliente = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: actualizarCliente,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['clientes']
            })

        }

    })

}

export const useCambiarEstadoCliente = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: cambiarEstadoCliente,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clientes'] })
    })
}

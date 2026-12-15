
import { useQuery } from '@tanstack/react-query'

import {
    obtenerClientes,
    obtenerClientePorId
} from '../api/clientesApi'


// Obtener listado de clientes
export const useClientes = () => {

    return useQuery({

        queryKey: ['clientes'],

        queryFn: obtenerClientes

    })

}


// Obtener un cliente por ID
export const useClientePorId = (id) => {

    return useQuery({

        queryKey: ['clientes', id],

        queryFn: ({ signal }) => obtenerClientePorId({
            id,
            signal
        }),

        enabled:
            Number.isInteger(id) &&
            id > 0 &&
            id <= 2147483647

    })

}

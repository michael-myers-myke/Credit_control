
import {
    useMutation,
    useQueryClient
} from '@tanstack/react-query'

import {
    crearRuta,
    actualizarRuta,
    cambiarEstadoRuta
} from '../api/rutasApi'


// Crear una ruta
export const useCrearRuta = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: crearRuta,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['rutas']
            })

        }

    })

}


// Actualizar una ruta
export const useActualizarRuta = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: actualizarRuta,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['rutas']
            })

        }

    })

}


// Activar o desactivar una ruta
export const useCambiarEstadoRuta = () => {

    const queryClient = useQueryClient()

    return useMutation({

        mutationFn: cambiarEstadoRuta,

        onSuccess: () => {

            return queryClient.invalidateQueries({
                queryKey: ['rutas']
            })

        }

    })

}

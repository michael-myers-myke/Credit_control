import { useQuery } from '@tanstack/react-query'


import {
    obtenerRutas,
    obtenerRutaPorId
} from '../api/rutasApi'



export const useRutas = () => {

    return useQuery({

        queryKey: ['rutas'],

        queryFn: obtenerRutas
    })
}


export const useRutaPorId = (id) => {

    return useQuery({
        queryKey: ['rutas', id],

        queryFn: ({signal}) => obtenerRutaPorId({
            id,
            signal
        }),

        enabled: Number.isInteger(id) && id > 0    
    })
}

import { useQuery } from '@tanstack/react-query'

import {
    obtenerCreditos,
    obtenerCreditoPorId
} from '../api/creditosApi'


export const useCreditos = ({ enabled = true } = {}) => {

    return useQuery({

        queryKey: ['creditos'],

        queryFn: obtenerCreditos,

        enabled

    })

}


export const useCreditoPorId = (id) => {

    return useQuery({

        queryKey: ['creditos', id],

        queryFn: ({ signal }) => obtenerCreditoPorId({
            id,
            signal
        }),

        enabled:
            Number.isInteger(id) &&
            id > 0 &&
            id <= 2147483647

    })

}

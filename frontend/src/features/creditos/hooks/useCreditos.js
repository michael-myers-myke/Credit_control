
import { useQuery } from '@tanstack/react-query'

import {
    obtenerCreditos,
    obtenerCreditoPorId
} from '../api/creditosApi'


export const useCreditos = ({
    enabled = true,
    usuarioId = null
} = {}) => {

    return useQuery({

        queryKey: [
            'creditos',
            'listado',
            usuarioId
        ],

        queryFn: obtenerCreditos,

        enabled

    })

}


export const useCreditoPorId = (
    id,
    {
        enabled = true,
        usuarioId = null
    } = {}
) => {

    return useQuery({

        queryKey: [
            'creditos',
            'detalle',
            usuarioId,
            id
        ],

        queryFn: ({ signal }) =>
            obtenerCreditoPorId({
                id,
                signal
            }),

        enabled:
            enabled &&
            Number.isInteger(id) &&
            id > 0 &&
            id <= 2147483647,

        staleTime: 0,

        refetchOnMount: 'always',

        retry: false,

        networkMode: 'always'

    })

}

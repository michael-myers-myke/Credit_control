import { useMutation } from '@tanstack/react-query'

import {
    registrarPago,
    verificarOperacionPago,
    descartarOperacionPago
} from '../api/pagosApi'


export const useRegistrarPago = () => {

    return useMutation({

        mutationFn: registrarPago,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}


export const useVerificarOperacionPago = () => {

    return useMutation({

        mutationFn: verificarOperacionPago,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}


export const useDescartarOperacionPago = () => {

    return useMutation({

        mutationFn: descartarOperacionPago,

        retry: false,

        networkMode: 'always',

        gcTime: 0

    })

}
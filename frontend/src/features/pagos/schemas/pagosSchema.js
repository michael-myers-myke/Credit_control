import { z } from 'zod'

import {
    METODOS_PAGO,
    aCentavos
} from '../utils/pagoOperacionUtils'


export const pagoDefaultValues = {
    monto: '',
    metodo_pago: 'efectivo'
}


export const crearPagoSchema = saldoPendiente => {

    const saldo = aCentavos(saldoPendiente)

    return z.object({

        monto: z.string()
            .trim()
            .refine(valor => {

                const monto = aCentavos(valor)

                return monto !== null && monto > 0n

            }, {
                message: 'Ingresa un monto válido mayor que cero.'
            })
            .refine(valor => {

                const monto = aCentavos(valor)

                return (
                    monto !== null &&
                    saldo !== null &&
                    monto <= saldo
                )

            }, {
                message: 'El monto no puede superar el saldo pendiente.'
            }),

        metodo_pago: z.enum(METODOS_PAGO, {
            message: 'Selecciona un método de pago válido.'
        })

    })

}
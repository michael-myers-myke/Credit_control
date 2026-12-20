import {
    z
} from 'zod'

import {
    esFechaCajaValida
} from '../../caja/utils/cajaValidations'

import {
    obtenerFechaColombia
} from '../../caja/utils/cajaConfig'


// ==========================================
// VALIDACIÓN DE RUTA
// ==========================================

const rutaSchema = z

    .number({

        error: 'Selecciona una ruta válida.'

    })

    .int(
        'El identificador de la ruta debe ser entero.'
    )

    .positive(
        'Selecciona una ruta válida.'
    )

    .max(
        2147483647,
        'El identificador de la ruta no es válido.'
    )


// ==========================================
// VALIDACIÓN DE FECHA
// ==========================================

const fechaSchema = z

    .string({

        error: 'Selecciona una fecha válida.'

    })

    .refine(

        fecha => esFechaCajaValida(fecha),

        {
            message: 'La fecha seleccionada no es válida.'
        }

    )

    .refine(

        fecha => fecha <= obtenerFechaColombia(),

        {
            message: 'No se permiten fechas futuras.'
        }

    )


// ==========================================
// ESQUEMA DE OPERACIÓN
// ==========================================

export const operacionCierreSchema = z.object({

    ruta_id: rutaSchema,

    fecha: fechaSchema

})
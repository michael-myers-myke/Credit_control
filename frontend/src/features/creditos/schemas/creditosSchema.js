
import { z } from 'zod'


// Obtener fecha actual en Colombia

export const hoyColombia = () => {

    return new Intl.DateTimeFormat('en-CA', {

        timeZone: 'America/Bogota',

        year: 'numeric',

        month: '2-digit',

        day: '2-digit'

    }).format(new Date())

}


// Validar que la fecha exista en el calendario

const esFechaValida = value => {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {

        return false

    }

    const fecha = new Date(`${value}T00:00:00Z`)

    return (
        !Number.isNaN(fecha.getTime()) &&
        fecha.toISOString().slice(0, 10) === value
    )

}


// Valores iniciales

export const creditoDefaultValues = {

    monto: '',

    tasa_interes: '',

    num_cuotas: '',

    periodicidad: '',

    fecha_desembolso: ''

}


// Esquema de validación

export const creditoSchema = z.object({

    // Capital

    monto: z.string()

        .trim()

        .min(1, 'El capital es obligatorio.')

        .regex(
            /^\d{1,10}(\.\d{1,2})?$/,
            'Ingresa un capital válido con máximo dos decimales.'
        )

        .refine(
            value => Number(value) > 0,
            'El capital debe ser mayor que cero.'
        ),


    // Tasa de interés

    tasa_interes: z.string()

        .trim()

        .min(1, 'La tasa de interés es obligatoria.')

        .regex(
            /^\d{1,3}(\.\d{1,2})?$/,
            'Ingresa una tasa válida con máximo dos decimales.'
        )

        .refine(
            value => Number(value) <= 100,
            'La tasa no puede superar el límite permitido.'
        ),


    // Número de cuotas

    num_cuotas: z.string()

        .trim()

        .min(1, 'El número de cuotas es obligatorio.')

        .regex(
            /^\d+$/,
            'Ingresa un número entero de cuotas.'
        )

        .refine(
            value =>
                Number(value) >= 1 &&
                Number(value) <= 365,
            'El número de cuotas debe estar entre 1 y 365.'
        ),


    // Periodicidad

    periodicidad: z.string()

        .refine(
            value =>
                ['semanal', 'quincenal'].includes(value),
            'Selecciona una periodicidad válida.'
        ),


    // Fecha de desembolso

    fecha_desembolso: z.string()

        .min(1, 'La fecha de desembolso es obligatoria.')

        .refine(
            esFechaValida,
            'Ingresa una fecha válida.'
        )

        .refine(
            value => value <= hoyColombia(),
            'La fecha no puede ser posterior a hoy.'
        )

})

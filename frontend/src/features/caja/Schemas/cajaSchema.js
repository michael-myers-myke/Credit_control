import { z } from 'zod'


// ==========================================
// VALIDACIÓN DE MONTO
// ==========================================

const montoSchema = z
    .string()

    .trim()

    .min(
        1,
        'El monto es obligatorio'
    )

    .transform(valor =>
        valor.replace(',', '.')
    )

    .pipe(

        z.string()

            .regex(
                /^\d{1,10}(\.\d{1,2})?$/,
                'Ingresa un monto válido de hasta 10 enteros y 2 decimales'
            )

            .refine(
                valor => /[1-9]/.test(valor),
                'El monto debe ser mayor que cero'
            )

    )


// ==========================================
// ESQUEMA DE MOVIMIENTO DE CAJA
// ==========================================

export const cajaMovimientoSchema = z.object({

    ruta_id: z
        .number({
            error: 'Selecciona una ruta válida'
        })

        .int('La ruta debe ser válida')

        .positive('Selecciona una ruta válida')

        .max(
            2147483647,
            'La ruta seleccionada no es válida'
        ),


    tipo: z.enum(

        [
            'base_inicial',
            'aporte',
            'retiro'
        ],

        {
            error: 'Selecciona un tipo de movimiento'
        }

    ),


    monto: montoSchema,


    descripcion: z
        .string()

        .trim()

        .optional()

        .transform(valor => valor || null)

})
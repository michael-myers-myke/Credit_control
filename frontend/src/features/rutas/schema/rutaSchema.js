
import { z } from 'zod'


// Validación del nombre de la ruta
const nombreSchema = z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(100, 'El nombre no puede superar los 100 caracteres.')


// Validación de identificadores
const idSchema = mensaje => z
    .string()
    .trim()
    .regex(/^\d+$/, mensaje)
    .transform(Number)
    .pipe(
        z.number()
            .int(mensaje)
            .min(1, mensaje)
            .max(2147483647, mensaje)
    )


// Campos compartidos
const camposBase = {

    nombre: nombreSchema,

    cobrador_id: idSchema(
        'Selecciona un cobrador válido.'
    )

}


// Esquema para crear una ruta
export const crearRutaSchema = z.object({

    ...camposBase,

    id_ciudad: idSchema(
        'Selecciona una ciudad válida.'
    )

})


// Esquema para actualizar una ruta
export const actualizarRutaSchema = z.object({

    ...camposBase

})

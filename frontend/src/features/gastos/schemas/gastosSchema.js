import { z } from 'zod'
import { CATEGORIAS_GASTOS, aCentavos, esIdValido, textoValido, fechaValida, UUID_V4_REGEX } from '../utils/gastoConfig'

export const gastosSchema = z.object({
    ruta_id: z.coerce.number().refine(esIdValido, { message: 'Selecciona una ruta válida.' }),
    descripcion: z.string().trim().refine(v => textoValido(v, 1, 200), { message: 'Ingresa una descripción de 1 a 200 caracteres.' }),
    monto: z.string().trim().refine(v => {
        const n = aCentavos(v)
        return n !== null && n > 0n
    }, { message: 'Ingresa un monto positivo con máximo 10 enteros y 2 decimales.' }),
    categoria: z.enum(CATEGORIAS_GASTOS, { message: 'Selecciona una categoría válida.' }),
    fecha_operacion: z.string().refine(fechaValida, { message: 'Fecha inválida.' })
})
export const motivoSchema = z.string().trim().refine(v => textoValido(v, 10, 500), {
    message: 'El motivo debe contener entre 10 y 500 caracteres.'
})
export const descarteManualSchema = gastosSchema.extend({
    usuarioId: z.coerce.number().refine(esIdValido, { message: 'ID de usuario inválido.' }),
    idempotencyKey: z.string().trim().regex(UUID_V4_REGEX, { message: 'UUID v4 inválido.' }),
    motivo: motivoSchema
})

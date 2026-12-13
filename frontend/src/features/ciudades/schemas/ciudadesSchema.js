
import { z } from 'zod'


export const ciudadSchema = z.object({

    nombre: z.string()
        .trim()
        .min(2, 'El nombre debe tener al menos 2 caracteres')
        .max(100, 'El nombre no puede superar los 100 caracteres'),

    pais: z.string()
        .trim()
        .min(2, 'El país debe tener al menos 2 caracteres')
        .max(100, 'El país no puede superar los 100 caracteres')

})


import { z } from 'zod'

// Validaciones compartidas
const usuarioBaseSchema = z.object({

    nombre: z.string()
        .trim()
        .min(2, 'Ingresa al menos 2 caracteres'),

    email: z.string()
        .trim()
        .min(1, 'El correo es obligatorio')
        .email('Ingresa un correo válido')

})

// Validaciones para crear usuarios
export const crearUsuarioSchema =
    usuarioBaseSchema.extend({

        password: z.string()
            .min(8, 'La contraseña debe tener al menos 8 caracteres')

    })

// Validaciones para actualizar usuarios
export const actualizarUsuarioSchema =
    usuarioBaseSchema.extend({

        rol: z.enum(['admin', 'cobrador'])

    })

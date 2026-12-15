
import { z } from 'zod'


// Validar textos obligatorios
const textoObligatorio = (campo, maximo) => {

    return z.string()
        .trim()
        .min(1, `${campo} es obligatorio.`)
        .refine(
            valor => [...valor].length <= maximo,
            `${campo} no puede superar ${maximo} caracteres.`
        )

}


// Validar textos opcionales
const textoOpcional = (campo, maximo) => {

    return z.string()
        .trim()
        .refine(
            valor => [...valor].length <= maximo,
            `${campo} no puede superar ${maximo} caracteres.`
        )
        .transform(valor => valor || null)

}


// Validar identificador de ruta
const rutaIdSchema = z.string()
    .regex(
        /^\d+$/,
        'Selecciona una ruta válida.'
    )
    .transform(Number)
    .pipe(
        z.number()
            .int()
            .min(1, 'Selecciona una ruta válida.')
            .max(2147483647, 'La ruta no es válida.')
    )


// Validar coordenadas opcionales
const coordenadaOpcional = (
    campo,
    minimo,
    maximo
) => {

    return z.string()
        .trim()
        .refine(
            valor =>
                valor === '' ||
                /^-?\d+(\.\d+)?$/.test(valor),

            `${campo} debe ser un número válido.`
        )
        .refine(
            valor =>
                valor === '' ||
                (
                    Number.isFinite(Number(valor)) &&
                    Number(valor) >= minimo &&
                    Number(valor) <= maximo
                ),

            `${campo} debe estar entre ${minimo} y ${maximo}.`
        )
        .transform(
            valor => valor === '' ? null : valor
        )

}


// Esquema de dirección principal
const direccionSchema = z.object({

    direccion: textoObligatorio(
        'La dirección',
        200
    ),

    referencia: textoOpcional(
        'La referencia',
        200
    ),

    latitud: coordenadaOpcional(
        'La latitud',
        -90,
        90
    ),

    longitud: coordenadaOpcional(
        'La longitud',
        -180,
        180
    )

})


// Información común del cliente
const clienteBaseSchema = z.object({

    nombre: textoObligatorio(
        'El nombre',
        100
    ),

    documento: textoObligatorio(
        'El documento',
        20
    ),

    telefono: textoOpcional(
        'El teléfono',
        20
    ),

    direccion: direccionSchema

})


// Esquema para crear clientes
export const crearClienteSchema =
    clienteBaseSchema.extend({

        ruta_id: rutaIdSchema

    })


// Esquema para actualizar clientes
export const actualizarClienteSchema =
    clienteBaseSchema

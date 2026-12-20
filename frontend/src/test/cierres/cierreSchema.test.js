import {

    describe,

    it,

    expect

} from 'vitest'

import {

    operacionCierreSchema

} from '../../features/cierres/schemas/cierreSchema'

import {

    obtenerFechaColombia

} from '../../features/caja/utils/cajaConfig'


const datosValidos = {

    ruta_id: 1,

    fecha: '2025-01-15'

}


describe('Validación de operaciones de cierre', () => {


    it('acepta una operación válida', () => {

        const resultado =
            operacionCierreSchema.safeParse(
                datosValidos
            )

        expect(resultado.success).toBe(true)

    })


    it('acepta la fecha actual de Colombia', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: obtenerFechaColombia()

            })

        expect(resultado.success).toBe(true)

    })


    it('acepta fechas históricas', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: '2024-01-01'

            })

        expect(resultado.success).toBe(true)

    })


    it('acepta una fecha de año bisiesto', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: '2024-02-29'

            })

        expect(resultado.success).toBe(true)

    })


    it('rechaza fechas futuras', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: '2099-12-31'

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza fechas inexistentes', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: '2025-02-31'

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una fecha vacía', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                fecha: ''

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una ruta igual a cero', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                ruta_id: 0

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una ruta negativa', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                ruta_id: -1

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una ruta decimal', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                ruta_id: 1.5

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una ruta fuera del rango permitido', () => {

        const resultado =
            operacionCierreSchema.safeParse({

                ...datosValidos,

                ruta_id: 2147483648

            })

        expect(resultado.success).toBe(false)

    })


    it('elimina campos adicionales', () => {

        const resultado =
            operacionCierreSchema.parse({

                ...datosValidos,

                caja_final: '1000000.00',

                cerrado_por: 25,

                total_gastos: '50000.00'

            })

        expect(resultado).toEqual(datosValidos)

    })

})
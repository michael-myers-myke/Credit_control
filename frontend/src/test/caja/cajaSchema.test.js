import {
    describe,
    it,
    expect
} from 'vitest'

import {
    cajaMovimientoSchema
} from '../../features/caja/Schemas/cajaSchema'


const movimientoValido = {

    ruta_id: 1,

    tipo: 'aporte',

    monto: '500000',

    descripcion: 'Aporte de capital'

}


describe('Validación de movimientos de caja', () => {


    it('acepta un movimiento válido', () => {

        const resultado =
            cajaMovimientoSchema.safeParse(
                movimientoValido
            )

        expect(resultado.success).toBe(true)

    })


    it('acepta una base inicial', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                tipo: 'base_inicial'

            })

        expect(resultado.success).toBe(true)

    })


    it('acepta un retiro', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                tipo: 'retiro'

            })

        expect(resultado.success).toBe(true)

    })


    it('rechaza una devolución manual', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                tipo: 'devolucion'

            })

        expect(resultado.success).toBe(false)

    })


    it('rechaza una ruta inválida', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                ruta_id: 0

            })

        expect(resultado.success).toBe(false)

    })


    it('normaliza la coma decimal', () => {

        const resultado =
            cajaMovimientoSchema.parse({

                ...movimientoValido,
                monto: '150000,50'

            })

        expect(resultado.monto).toBe('150000.50')

    })


    it('convierte una descripción vacía en null', () => {

        const resultado =
            cajaMovimientoSchema.parse({

                ...movimientoValido,
                descripcion: '   '

            })

        expect(resultado.descripcion).toBeNull()

    })


    it('acepta el monto mínimo permitido', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                monto: '0.01'

            })

        expect(resultado.success).toBe(true)

    })


    it('acepta el monto máximo permitido', () => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                monto: '9999999999.99'

            })

        expect(resultado.success).toBe(true)

    })


    it.each([

        '',
        '0',
        '0.00',
        '-1000',
        '100.567',
        '10000000000',
        '1.000.000',
        'abc',
        '1e5'

    ])('rechaza el monto inválido "%s"', monto => {

        const resultado =
            cajaMovimientoSchema.safeParse({

                ...movimientoValido,
                monto

            })

        expect(resultado.success).toBe(false)

    })

})
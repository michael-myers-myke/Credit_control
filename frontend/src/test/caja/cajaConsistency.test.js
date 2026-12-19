import {
    describe,
    it,
    expect
} from 'vitest'

import {
    validarConsistenciaCaja
} from '../../features/caja/utils/cajaConsistency'


const cajaValida = {

    caja_inicial: '2000000.00',

    caja_final: '2350000.00',

    dia: {

        cobrado: '800000.00',

        prestado: '500000.00',

        gastos: '50000.00',

        movimientos: '100000.00',

        neto: '350000.00'

    }

}


describe('Consistencia financiera de caja', () => {


    it('acepta una caja consistente', () => {

        expect(

            validarConsistenciaCaja(cajaValida)

        ).toBe(true)

    })


    it('rechaza un saldo final incorrecto', () => {

        expect(() =>

            validarConsistenciaCaja({

                ...cajaValida,

                caja_final: '3000000.00'

            })

        ).toThrow(
            'El saldo final no coincide'
        )

    })


    it('rechaza un neto diario incorrecto', () => {

        expect(() =>

            validarConsistenciaCaja({

                ...cajaValida,

                dia: {

                    ...cajaValida.dia,

                    neto: '500000.00'

                }

            })

        ).toThrow(
            'El neto del día no coincide'
        )

    })


    it('acepta una caja sin movimientos', () => {

        const caja = {

            caja_inicial: '1000000.00',

            caja_final: '1000000.00',

            dia: {

                cobrado: '0.00',

                prestado: '0.00',

                gastos: '0.00',

                movimientos: '0.00',

                neto: '0.00'

            }

        }

        expect(
            validarConsistenciaCaja(caja)
        ).toBe(true)

    })


    it('acepta una caja completamente en cero', () => {

        const caja = {

            caja_inicial: '0.00',

            caja_final: '0.00',

            dia: {

                cobrado: '0.00',

                prestado: '0.00',

                gastos: '0.00',

                movimientos: '0.00',

                neto: '0.00'

            }

        }

        expect(
            validarConsistenciaCaja(caja)
        ).toBe(true)

    })


    it('acepta un neto diario negativo', () => {

        const caja = {

            caja_inicial: '1000000.00',

            caja_final: '700000.00',

            dia: {

                cobrado: '100000.00',

                prestado: '300000.00',

                gastos: '100000.00',

                movimientos: '0.00',

                neto: '-300000.00'

            }

        }

        expect(
            validarConsistenciaCaja(caja)
        ).toBe(true)

    })


    it('acepta una caja con retiros', () => {

        const caja = {

            caja_inicial: '1000000.00',

            caja_final: '800000.00',

            dia: {

                cobrado: '0.00',

                prestado: '0.00',

                gastos: '0.00',

                movimientos: '-200000.00',

                neto: '-200000.00'

            }

        }

        expect(
            validarConsistenciaCaja(caja)
        ).toBe(true)

    })


    it('mantiene la precisión de los centavos', () => {

        const caja = {

            caja_inicial: '0.10',

            caja_final: '0.30',

            dia: {

                cobrado: '0.20',

                prestado: '0.00',

                gastos: '0.00',

                movimientos: '0.00',

                neto: '0.20'

            }

        }

        expect(
            validarConsistenciaCaja(caja)
        ).toBe(true)

    })


    it('rechaza una diferencia de un centavo', () => {

        expect(() =>

            validarConsistenciaCaja({

                ...cajaValida,

                caja_final: '2350000.01'

            })

        ).toThrow()

    })


    it('rechaza valores monetarios inválidos', () => {

        expect(() =>

            validarConsistenciaCaja({

                ...cajaValida,

                caja_inicial: 'incorrecto'

            })

        ).toThrow()

    })


    it('rechaza una caja sin desglose', () => {

        expect(() =>

            validarConsistenciaCaja({

                caja_inicial: '1000.00',

                caja_final: '1000.00'

            })

        ).toThrow()

    })


    it('rechaza una respuesta nula', () => {

        expect(() =>

            validarConsistenciaCaja(null)

        ).toThrow()

    })

})
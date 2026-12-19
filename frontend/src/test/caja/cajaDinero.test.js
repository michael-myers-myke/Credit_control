import {
    describe,
    it,
    expect
} from 'vitest'

import {
    aCentavosCaja,
    centavosATextoCaja,
    calcularSaldoProyectado
} from '../../features/caja/utils/cajaDinero'


describe('Conversión monetaria de caja', () => {


    it('convierte un entero a centavos', () => {

        expect(
            aCentavosCaja('1000')
        ).toBe(100000n)

    })


    it('convierte un monto decimal', () => {

        expect(
            aCentavosCaja('1000.50')
        ).toBe(100050n)

    })


    it('convierte un valor negativo', () => {

        expect(
            aCentavosCaja('-150.25')
        ).toBe(-15025n)

    })


    it('rechaza un valor inválido', () => {

        expect(
            aCentavosCaja('abc')
        ).toBeNull()

    })


    it('convierte centavos a texto', () => {

        expect(
            centavosATextoCaja(150025n)
        ).toBe('1500.25')

    })


    it('convierte centavos negativos a texto', () => {

        expect(
            centavosATextoCaja(-1550n)
        ).toBe('-15.50')

    })

})


describe('Saldo proyectado de caja', () => {


    it('incrementa el saldo con un aporte', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '1000000.00',

            monto: '500000.00',

            tipo: 'aporte'

        })

        expect(resultado).toBe('1500000.00')

    })


    it('incrementa el saldo con una base inicial', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '0.00',

            monto: '2000000.00',

            tipo: 'base_inicial'

        })

        expect(resultado).toBe('2000000.00')

    })


    it('disminuye el saldo con un retiro', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '1000000.00',

            monto: '300000.00',

            tipo: 'retiro'

        })

        expect(resultado).toBe('700000.00')

    })


    it('permite proyectar un saldo de cero', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '500000.00',

            monto: '500000.00',

            tipo: 'retiro'

        })

        expect(resultado).toBe('0.00')

    })


    it('identifica un saldo negativo', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '100000.00',

            monto: '150000.00',

            tipo: 'retiro'

        })

        expect(resultado).toBe('-50000.00')

    })


    it('mantiene la precisión decimal', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '0.10',

            monto: '0.20',

            tipo: 'aporte'

        })

        expect(resultado).toBe('0.30')

    })


    it('rechaza un tipo de movimiento inválido', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '1000.00',

            monto: '100.00',

            tipo: 'devolucion'

        })

        expect(resultado).toBeNull()

    })


    it('rechaza un monto igual a cero', () => {

        const resultado = calcularSaldoProyectado({

            saldo: '1000.00',

            monto: '0.00',

            tipo: 'aporte'

        })

        expect(resultado).toBeNull()

    })

})
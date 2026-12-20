import {
    describe,
    it,
    expect
} from 'vitest'

import {

    formatMontoCierre,

    formatFechaCierre,

    formatFechaHoraCierre

} from '../../features/cierres/utils/cierreFormatters'


describe('Formateadores monetarios de cierres', () => {


    it('formatea un monto en pesos colombianos', () => {

        const resultado =
            formatMontoCierre('696000.00')

        expect(resultado).toContain('696.000')

    })


    it('formatea un monto igual a cero', () => {

        const resultado =
            formatMontoCierre('0.00')

        expect(resultado).toContain('0')

    })


    it('conserva los centavos', () => {

        const resultado =
            formatMontoCierre('150000.50')

        expect(resultado).toContain('150.000,5')

    })


    it('devuelve un marcador para montos nulos', () => {

        expect(

            formatMontoCierre(null)

        ).toBe('—')

    })


    it('devuelve un marcador para montos inválidos', () => {

        expect(

            formatMontoCierre('abc')

        ).toBe('—')

    })

})


describe('Formateadores de fechas de cierres', () => {


    it('formatea la fecha operativa', () => {

        expect(

            formatFechaCierre('2026-12-19')

        ).toBe('19/12/2026')

    })


    it('devuelve un marcador para una fecha vacía', () => {

        expect(

            formatFechaCierre(null)

        ).toBe('—')

    })


    it('formatea una fecha y hora válida', () => {

        const resultado = formatFechaHoraCierre(
            '2026-12-19T22:30:00.000Z'
        )

        expect(resultado).toContain('2026')

        expect(resultado).toContain('05:30')

    })


    it('respeta el cambio de día en Colombia', () => {

        const resultado = formatFechaHoraCierre(
            '2026-12-20T02:00:00.000Z'
        )

        expect(resultado).toContain('19/12/2026')

    })


    it('rechaza una fecha y hora inválida', () => {

        expect(

            formatFechaHoraCierre('fecha-invalida')

        ).toBe('—')

    })


    it('rechaza una fecha y hora nula', () => {

        expect(

            formatFechaHoraCierre(null)

        ).toBe('—')

    })

})
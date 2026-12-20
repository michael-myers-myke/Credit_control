import {

    describe,

    it,

    expect

} from 'vitest'

import {

    coincidenResumenesCaja,

    coincideCierreRegistrado

} from '../../features/cierres/utils/cierreComparacion'


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const caja = {

    ruta: {

        id: 1,

        nombre: 'Cobro Sociedad'

    },

    fecha: '2025-01-15',

    caja_inicial: '612000.00',

    caja_final: '696000.00',

    dia: {

        cobrado: '84000.00',

        prestado: '0.00',

        gastos: '0.00',

        movimientos: '0.00',

        neto: '84000.00'

    }

}


const cierre = {

    id: 10,

    ruta_id: 1,

    fecha: '2025-01-15',

    caja_final: '696000.00',

    total_cobrado: '84000.00',

    total_prestado: '0.00',

    total_gastos: '0.00'

}


// ==========================================
// COMPARACIÓN DE RESÚMENES
// ==========================================

describe('Comparación de resúmenes financieros', () => {


    it('acepta resúmenes idénticos', () => {

        expect(

            coincidenResumenesCaja(caja, caja)

        ).toBe(true)

    })


    it('acepta importes monetarios equivalentes', () => {

        const actual = {

            ...caja,

            caja_final: '696000'

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(true)

    })


    it('detecta un cambio en el saldo inicial', () => {

        const actual = {

            ...caja,

            caja_inicial: '600000.00'

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('detecta un cambio en el saldo final', () => {

        const actual = {

            ...caja,

            caja_final: '746000.00'

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('detecta una diferencia de un centavo', () => {

        const actual = {

            ...caja,

            caja_final: '696000.01'

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('detecta cambios de ruta', () => {

        const actual = {

            ...caja,

            ruta: {

                id: 2,

                nombre: 'Ruta Norte'

            }

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('detecta cambios de fecha', () => {

        const actual = {

            ...caja,

            fecha: '2025-01-16'

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it.each([

        'cobrado',

        'prestado',

        'gastos',

        'movimientos',

        'neto'

    ])('detecta cambios en %s', campo => {

        const actual = {

            ...caja,

            dia: {

                ...caja.dia,

                [campo]: '999999.00'

            }

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('detecta cambios aunque el saldo final sea igual', () => {

        const actual = {

            ...caja,

            dia: {

                ...caja.dia,

                cobrado: '94000.00',

                gastos: '10000.00'

            }

        }

        expect(

            coincidenResumenesCaja(caja, actual)

        ).toBe(false)

    })


    it('rechaza un resumen nulo', () => {

        expect(

            coincidenResumenesCaja(caja, null)

        ).toBe(false)

    })

})


// ==========================================
// COMPARACIÓN DEL CIERRE REGISTRADO
// ==========================================

describe('Comparación del cierre registrado', () => {


    it('acepta un cierre coincidente', () => {

        expect(

            coincideCierreRegistrado(caja, cierre)

        ).toBe(true)

    })


    it('detecta un saldo final diferente', () => {

        expect(

            coincideCierreRegistrado(caja, {

                ...cierre,

                caja_final: '700000.00'

            })

        ).toBe(false)

    })


    it('detecta un cierre de otra ruta', () => {

        expect(

            coincideCierreRegistrado(caja, {

                ...cierre,

                ruta_id: 2

            })

        ).toBe(false)

    })


    it('detecta un cierre de otra fecha', () => {

        expect(

            coincideCierreRegistrado(caja, {

                ...cierre,

                fecha: '2025-01-16'

            })

        ).toBe(false)

    })


    it('rechaza un cierre inexistente', () => {

        expect(

            coincideCierreRegistrado(caja, null)

        ).toBe(false)

    })

})
import {
    describe,
    it,
    expect
} from 'vitest'

import {

    esIdCajaValido,

    esFechaCajaValida,

    esMontoCajaValido,

    validarResumenCaja,

    validarMovimientosCaja

} from '../../features/caja/utils/cajaValidations'


const cajaValida = {

    ruta: {
        id: 1,
        nombre: 'Ruta Centro'
    },

    fecha: '2026-01-15',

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


const movimientoValido = {

    id: 1,

    ruta_id: 1,

    fecha: '2026-01-15',

    tipo: 'aporte',

    monto: '100000.00',

    descripcion: 'Aporte de prueba',

    registrado_por: 'Administrador'

}


describe('Validación de identificadores', () => {


    it('acepta un identificador válido', () => {

        expect(esIdCajaValido(1)).toBe(true)

    })


    it('rechaza el identificador cero', () => {

        expect(esIdCajaValido(0)).toBe(false)

    })


    it('rechaza identificadores negativos', () => {

        expect(esIdCajaValido(-1)).toBe(false)

    })


    it('rechaza identificadores decimales', () => {

        expect(esIdCajaValido(1.5)).toBe(false)

    })


    it('rechaza valores booleanos', () => {

        expect(esIdCajaValido(true)).toBe(false)

    })

})


describe('Validación de fechas', () => {


    it('acepta una fecha válida', () => {

        expect(
            esFechaCajaValida('2026-01-15')
        ).toBe(true)

    })


    it('acepta una fecha de año bisiesto', () => {

        expect(
            esFechaCajaValida('2024-02-29')
        ).toBe(true)

    })


    it('rechaza una fecha inexistente', () => {

        expect(
            esFechaCajaValida('2026-02-31')
        ).toBe(false)

    })


    it('rechaza un mes inexistente', () => {

        expect(
            esFechaCajaValida('2026-13-01')
        ).toBe(false)

    })


    it('rechaza un formato incorrecto', () => {

        expect(
            esFechaCajaValida('15/01/2026')
        ).toBe(false)

    })

})


describe('Validación de montos de caja', () => {


    it('acepta un monto válido', () => {

        expect(
            esMontoCajaValido('150000.50')
        ).toBe(true)

    })


    it('acepta un saldo negativo', () => {

        expect(
            esMontoCajaValido('-150000.50')
        ).toBe(true)

    })


    it('rechaza montos con más de dos decimales', () => {

        expect(
            esMontoCajaValido('150.555')
        ).toBe(false)

    })


    it('rechaza un monto nulo', () => {

        expect(
            esMontoCajaValido(null)
        ).toBe(false)

    })

})


describe('Validación del resumen financiero', () => {


    it('acepta un resumen válido', () => {

        const resultado = validarResumenCaja({

            caja: cajaValida,

            rutaId: 1,

            fecha: '2026-01-15'

        })

        expect(resultado).toEqual(cajaValida)

    })


    it('rechaza una caja de otra ruta', () => {

        expect(() => validarResumenCaja({

            caja: cajaValida,

            rutaId: 2,

            fecha: '2026-01-15'

        })).toThrow()

    })


    it('rechaza una caja de otra fecha', () => {

        expect(() => validarResumenCaja({

            caja: cajaValida,

            rutaId: 1,

            fecha: '2026-01-16'

        })).toThrow()

    })


    it('rechaza un saldo inválido', () => {

        expect(() => validarResumenCaja({

            caja: {

                ...cajaValida,

                caja_final: 'abc'

            },

            rutaId: 1,

            fecha: '2026-01-15'

        })).toThrow()

    })

})


describe('Validación del historial de movimientos', () => {


    it('acepta un historial válido', () => {

        const resultado = validarMovimientosCaja({

            movimientos: [movimientoValido],

            rutaId: 1,

            fecha: '2026-01-15'

        })

        expect(resultado).toHaveLength(1)

    })


    it('acepta un historial vacío', () => {

        const resultado = validarMovimientosCaja({

            movimientos: [],

            rutaId: 1,

            fecha: '2026-01-15'

        })

        expect(resultado).toEqual([])

    })


    it('rechaza movimientos de otra ruta', () => {

        expect(() => validarMovimientosCaja({

            movimientos: [movimientoValido],

            rutaId: 2,

            fecha: '2026-01-15'

        })).toThrow()

    })


    it('rechaza movimientos de otra fecha', () => {

        expect(() => validarMovimientosCaja({

            movimientos: [movimientoValido],

            rutaId: 1,

            fecha: '2026-01-16'

        })).toThrow()

    })


    it('rechaza identificadores duplicados', () => {

        expect(() => validarMovimientosCaja({

            movimientos: [

                movimientoValido,

                movimientoValido

            ],

            rutaId: 1,

            fecha: '2026-01-15'

        })).toThrow()

    })


    it('rechaza movimientos con monto negativo', () => {

        expect(() => validarMovimientosCaja({

            movimientos: [

                {

                    ...movimientoValido,

                    monto: '-1000'

                }

            ],

            rutaId: 1,

            fecha: '2026-01-15'

        })).toThrow()

    })

})
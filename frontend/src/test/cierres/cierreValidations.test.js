import {

    describe,

    it,

    expect

} from 'vitest'

import {

    validarCierre,

    validarListadoCierres,

    esFechaHoraCierreValida

} from '../../features/cierres/utils/cierreValidations'


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const cierreValido = {

    id: 1,

    ruta_id: 1,

    ruta: 'Cobro Sociedad',

    fecha: '2026-12-19',

    caja_final: '696000.00',

    total_cobrado: '84000.00',

    total_prestado: '0.00',

    total_gastos: '0.00',

    cerrado_por: 'Administrador',

    cerrado_en: '2026-12-19T22:30:00.000Z',

    reabierto_en: null

}


const cierreReabierto = {

    ...cierreValido,

    id: 2,

    reabierto_en: '2026-12-20T14:00:00.000Z'

}


// ==========================================
// VALIDACIÓN DE FECHAS
// ==========================================

describe('Validación de fechas y horas de cierre', () => {


    it('acepta una fecha y hora válida', () => {

        expect(

            esFechaHoraCierreValida(
                '2026-12-19T22:30:00.000Z'
            )

        ).toBe(true)

    })


    it('rechaza una fecha inválida', () => {

        expect(

            esFechaHoraCierreValida('incorrecta')

        ).toBe(false)

    })


    it('rechaza una fecha nula', () => {

        expect(

            esFechaHoraCierreValida(null)

        ).toBe(false)

    })

})


// ==========================================
// VALIDACIÓN DE CIERRES
// ==========================================

describe('Validación individual de cierres', () => {


    it('acepta un cierre válido', () => {

        expect(

            validarCierre(cierreValido)

        ).toEqual(cierreValido)

    })


    it('acepta un cierre reabierto', () => {

        expect(

            validarCierre(cierreReabierto)

        ).toEqual(cierreReabierto)

    })


    it('rechaza un cierre nulo', () => {

        expect(() =>

            validarCierre(null)

        ).toThrow()

    })


    it('rechaza un identificador inválido', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                id: 0

            })

        ).toThrow()

    })


    it('rechaza una ruta inválida', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                ruta_id: -1

            })

        ).toThrow()

    })


    it('rechaza una fecha operativa inexistente', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                fecha: '2026-02-31'

            })

        ).toThrow()

    })


    it('rechaza un saldo inválido', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                caja_final: 'abc'

            })

        ).toThrow()

    })


    it('rechaza un responsable vacío', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                cerrado_por: '   '

            })

        ).toThrow()

    })


    it('rechaza una fecha de cierre inválida', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                cerrado_en: 'incorrecta'

            })

        ).toThrow()

    })


    it('rechaza una fecha de reapertura inválida', () => {

        expect(() =>

            validarCierre({

                ...cierreValido,

                reabierto_en: 'incorrecta'

            })

        ).toThrow()

    })

})


// ==========================================
// VALIDACIÓN DEL HISTORIAL
// ==========================================

describe('Validación del historial de cierres', () => {


    it('acepta un historial vacío', () => {

        expect(

            validarListadoCierres({

                cierres: []

            })

        ).toEqual([])

    })


    it('acepta un historial válido', () => {

        expect(

            validarListadoCierres({

                cierres: [cierreValido],

                rutaId: 1

            })

        ).toHaveLength(1)

    })


    it('rechaza identificadores duplicados', () => {

        expect(() =>

            validarListadoCierres({

                cierres: [

                    cierreValido,

                    cierreValido

                ]

            })

        ).toThrow()

    })


    it('rechaza cierres de otra ruta', () => {

        expect(() =>

            validarListadoCierres({

                cierres: [cierreValido],

                rutaId: 2

            })

        ).toThrow()

    })


    it('rechaza cierres de otra fecha', () => {

        expect(() =>

            validarListadoCierres({

                cierres: [cierreValido],

                fecha: '2026-12-18'

            })

        ).toThrow()

    })


    it('rechaza dos cierres vigentes de la misma jornada', () => {

        expect(() =>

            validarListadoCierres({

                cierres: [

                    cierreValido,

                    {

                        ...cierreValido,

                        id: 3

                    }

                ]

            })

        ).toThrow(
            'Existe más de un cierre vigente'
        )

    })


    it('acepta un cierre reabierto y otro vigente', () => {

        expect(

            validarListadoCierres({

                cierres: [

                    cierreReabierto,

                    cierreValido

                ]

            })

        ).toHaveLength(2)

    })


    it('acepta cierres vigentes de fechas diferentes', () => {

        expect(

            validarListadoCierres({

                cierres: [

                    cierreValido,

                    {

                        ...cierreValido,

                        id: 3,

                        fecha: '2026-12-18'

                    }

                ]

            })

        ).toHaveLength(2)

    })

})
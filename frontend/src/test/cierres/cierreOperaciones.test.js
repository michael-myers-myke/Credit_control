import {

    describe,

    it,

    expect

} from 'vitest'

import {

    validarCierreRegistrado,

    validarReaperturaRegistrada

} from '../../features/cierres/utils/cierreValidations'


const cierre = {

    id: 10,

    ruta_id: 1,

    fecha: '2025-01-15',

    caja_final: '696000.00',

    total_cobrado: '84000.00',

    total_prestado: '0.00',

    total_gastos: '0.00',

    cerrado_por: 5,

    cerrado_en: '2025-01-15T22:30:00.000Z'

}


const reapertura = {

    id: 10,

    ruta_id: 1,

    fecha: '2025-01-15',

    reabierto_por: 5,

    reabierto_en: '2025-01-16T14:00:00.000Z'

}


const contexto = {

    rutaId: 1,

    fecha: '2025-01-15',

    usuarioId: 5

}


// ==========================================
// RESPUESTAS DE CIERRE
// ==========================================

describe('Validación del cierre registrado', () => {


    it('acepta una respuesta válida', () => {

        expect(

            validarCierreRegistrado({

                ...contexto,

                cierre

            })

        ).toEqual(cierre)

    })


    it('rechaza un cierre de otra ruta', () => {

        expect(() =>

            validarCierreRegistrado({

                ...contexto,

                rutaId: 2,

                cierre

            })

        ).toThrow()

    })


    it('rechaza un cierre de otra fecha', () => {

        expect(() =>

            validarCierreRegistrado({

                ...contexto,

                fecha: '2025-01-16',

                cierre

            })

        ).toThrow()

    })


    it('rechaza un cierre de otro usuario', () => {

        expect(() =>

            validarCierreRegistrado({

                ...contexto,

                usuarioId: 8,

                cierre

            })

        ).toThrow()

    })


    it('rechaza valores monetarios inválidos', () => {

        expect(() =>

            validarCierreRegistrado({

                ...contexto,

                cierre: {

                    ...cierre,

                    caja_final: 'incorrecto'

                }

            })

        ).toThrow()

    })


    it('rechaza un cierre sin identificador', () => {

        expect(() =>

            validarCierreRegistrado({

                ...contexto,

                cierre: {

                    ...cierre,

                    id: null

                }

            })

        ).toThrow()

    })

})


// ==========================================
// RESPUESTAS DE REAPERTURA
// ==========================================

describe('Validación de la reapertura registrada', () => {


    it('acepta una reapertura válida', () => {

        expect(

            validarReaperturaRegistrada({

                ...contexto,

                reapertura,

                cierreId: 10

            })

        ).toEqual(reapertura)

    })


    it('rechaza una reapertura de otro cierre', () => {

        expect(() =>

            validarReaperturaRegistrada({

                ...contexto,

                reapertura,

                cierreId: 15

            })

        ).toThrow()

    })


    it('rechaza una reapertura de otra ruta', () => {

        expect(() =>

            validarReaperturaRegistrada({

                ...contexto,

                rutaId: 8,

                reapertura,

                cierreId: 10

            })

        ).toThrow()

    })


    it('rechaza una reapertura de otro usuario', () => {

        expect(() =>

            validarReaperturaRegistrada({

                ...contexto,

                usuarioId: 20,

                reapertura,

                cierreId: 10

            })

        ).toThrow()

    })


    it('rechaza una fecha de reapertura inválida', () => {

        expect(() =>

            validarReaperturaRegistrada({

                ...contexto,

                cierreId: 10,

                reapertura: {

                    ...reapertura,

                    reabierto_en: null

                }

            })

        ).toThrow()

    })


    it('rechaza una respuesta vacía', () => {

        expect(() =>

            validarReaperturaRegistrada({

                ...contexto,

                cierreId: 10,

                reapertura: null

            })

        ).toThrow()

    })

})
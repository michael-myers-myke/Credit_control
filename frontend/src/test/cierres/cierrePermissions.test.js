import {

    describe,

    it,

    expect

} from 'vitest'

import {

    puedeCerrarPorRol,

    puedeReabrirPorRol,

    puedeCerrarJornada,

    esFechaOperacionValida,

    obtenerCierrePosteriorVigente,

    evaluarReapertura

} from '../../features/cierres/utils/cierrePermissions'

import {

    ESTADOS_CIERRE

} from '../../features/cierres/utils/cierreConfig'


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const cierreVigente = {

    id: 1,

    ruta_id: 10,

    fecha: '2025-01-15',

    reabierto_en: null

}


const cierrePosterior = {

    id: 2,

    ruta_id: 10,

    fecha: '2025-01-16',

    reabierto_en: null

}


const cierreReabierto = {

    ...cierreVigente,

    reabierto_en: '2025-01-16T14:00:00.000Z'

}


const contextoCierre = {

    rol: 'admin',

    estado: ESTADOS_CIERRE.ABIERTO,

    fecha: '2025-01-15',

    rutaId: 10

}


const contextoReapertura = {

    rol: 'admin',

    cierre: cierreVigente,

    cierres: [cierreVigente]

}


// ==========================================
// PERMISOS POR ROL
// ==========================================

describe('Permisos de cierres por rol', () => {


    it('permite cerrar al administrador', () => {

        expect(
            puedeCerrarPorRol('admin')
        ).toBe(true)

    })


    it('permite cerrar al cobrador', () => {

        expect(
            puedeCerrarPorRol('cobrador')
        ).toBe(true)

    })


    it('rechaza un rol desconocido', () => {

        expect(
            puedeCerrarPorRol('invitado')
        ).toBe(false)

    })


    it('permite reabrir al administrador', () => {

        expect(
            puedeReabrirPorRol('admin')
        ).toBe(true)

    })


    it('impide reabrir al cobrador', () => {

        expect(
            puedeReabrirPorRol('cobrador')
        ).toBe(false)

    })

})


// ==========================================
// VALIDACIÓN DE FECHAS
// ==========================================

describe('Fechas de operación', () => {


    it('acepta una fecha histórica', () => {

        expect(

            esFechaOperacionValida('2025-01-15')

        ).toBe(true)

    })


    it('rechaza una fecha futura', () => {

        expect(

            esFechaOperacionValida('2099-01-15')

        ).toBe(false)

    })


    it('rechaza una fecha inexistente', () => {

        expect(

            esFechaOperacionValida('2025-02-31')

        ).toBe(false)

    })

})


// ==========================================
// DISPONIBILIDAD DE CIERRE
// ==========================================

describe('Disponibilidad de cierre de jornada', () => {


    it('permite cerrar una jornada abierta', () => {

        expect(

            puedeCerrarJornada(contextoCierre)

        ).toBe(true)

    })


    it('permite cerrar una jornada reabierta', () => {

        expect(

            puedeCerrarJornada({

                ...contextoCierre,

                estado: ESTADOS_CIERRE.REABIERTO

            })

        ).toBe(true)

    })


    it('impide cerrar una jornada cerrada', () => {

        expect(

            puedeCerrarJornada({

                ...contextoCierre,

                estado: ESTADOS_CIERRE.CERRADO

            })

        ).toBe(false)

    })


    it('impide cerrar una jornada sin estado', () => {

        expect(

            puedeCerrarJornada({

                ...contextoCierre,

                estado: null

            })

        ).toBe(false)

    })


    it('impide cerrar una ruta inválida', () => {

        expect(

            puedeCerrarJornada({

                ...contextoCierre,

                rutaId: 0

            })

        ).toBe(false)

    })

})


// ==========================================
// CIERRES POSTERIORES
// ==========================================

describe('Búsqueda de cierres posteriores', () => {


    it('detecta un cierre posterior vigente', () => {

        const resultado =
            obtenerCierrePosteriorVigente({

                cierres: [

                    cierreVigente,

                    cierrePosterior

                ],

                rutaId: 10,

                fecha: '2025-01-15'

            })

        expect(resultado).toEqual(cierrePosterior)

    })


    it('ignora cierres posteriores reabiertos', () => {

        const resultado =
            obtenerCierrePosteriorVigente({

                cierres: [

                    {

                        ...cierrePosterior,

                        reabierto_en:
                            '2025-01-17T15:00:00.000Z'

                    }

                ],

                rutaId: 10,

                fecha: '2025-01-15'

            })

        expect(resultado).toBeNull()

    })


    it('ignora cierres de otras rutas', () => {

        const resultado =
            obtenerCierrePosteriorVigente({

                cierres: [cierrePosterior],

                rutaId: 25,

                fecha: '2025-01-15'

            })

        expect(resultado).toBeNull()

    })


    it('obtiene el cierre posterior más reciente', () => {

        const masReciente = {

            ...cierrePosterior,

            id: 3,

            fecha: '2025-01-20'

        }

        const resultado =
            obtenerCierrePosteriorVigente({

                cierres: [

                    masReciente,

                    cierrePosterior,

                    cierreVigente

                ],

                rutaId: 10,

                fecha: '2025-01-15'

            })

        expect(resultado).toEqual(masReciente)

    })

})


// ==========================================
// EVALUACIÓN DE REAPERTURA
// ==========================================

describe('Evaluación de reapertura', () => {


    it('permite reabrir un cierre vigente', () => {

        const resultado =
            evaluarReapertura(contextoReapertura)

        expect(resultado.permitido).toBe(true)

    })


    it('rechaza una reapertura de cobrador', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            rol: 'cobrador'

        })

        expect(resultado.permitido).toBe(false)

        expect(resultado.motivo).toBe('SIN_PERMISO')

    })


    it('rechaza un cierre inexistente', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierre: null

        })

        expect(resultado.motivo).toBe(
            'CIERRE_INVALIDO'
        )

    })


    it('rechaza un cierre previamente reabierto', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierre: cierreReabierto

        })

        expect(resultado.motivo).toBe(
            'YA_REABIERTO'
        )

    })


    it('rechaza un historial no disponible', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierres: null

        })

        expect(resultado.motivo).toBe(
            'HISTORIAL_NO_DISPONIBLE'
        )

    })


    it('rechaza un cierre que dejó de estar vigente', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierres: [cierreReabierto]

        })

        expect(resultado.motivo).toBe(
            'CIERRE_NO_VIGENTE'
        )

    })


    it('rechaza una jornada con cierre posterior', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierres: [

                cierreVigente,

                cierrePosterior

            ]

        })

        expect(resultado.permitido).toBe(false)

        expect(resultado.motivo).toBe(
            'CIERRE_POSTERIOR'
        )

        expect(resultado.cierrePosterior).toEqual(
            cierrePosterior
        )

    })


    it('rechaza un cierre sustituido por otro', () => {

        const resultado = evaluarReapertura({

            ...contextoReapertura,

            cierres: [

                {

                    ...cierreVigente,

                    id: 99

                }

            ]

        })

        expect(resultado.motivo).toBe(
            'CIERRE_NO_VIGENTE'
        )

    })

})
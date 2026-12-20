import {
    describe,
    expect,
    it
} from 'vitest'

import {
    buscarBloqueo
} from '../../features/cierres/utils/bloqueoContable'


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const crearCierre = ({
    id = 1,
    rutaId = 1,
    fecha = '2026-01-15',
    reabiertoEn = null
} = {}) => ({

    id,

    ruta_id: rutaId,

    fecha,

    reabierto_en: reabiertoEn

})


const consultar = ({

    cierres = [],

    rutaId = 1,

    fecha = '2026-01-15',

    alcance = 'desde'

} = {}) => buscarBloqueo({

    cierres,

    rutaId,

    fecha,

    alcance

})


// ==========================================
// JORNADAS ABIERTAS
// ==========================================

describe('Jornadas abiertas', () => {

    it('permite operar sin cierres', () => {

        expect(
            consultar()
        ).toBeNull()

    })


    it('permite operar después del último cierre', () => {

        const cierre = crearCierre()

        expect(

            consultar({

                cierres: [cierre],

                fecha: '2026-01-16'

            })

        ).toBeNull()

    })

})


// ==========================================
// JORNADAS CERRADAS
// ==========================================

describe('Jornadas cerradas', () => {

    it('bloquea la misma fecha del cierre', () => {

        const cierre = crearCierre()

        expect(

            consultar({

                cierres: [cierre]

            })

        ).toEqual(cierre)

    })


    it('bloquea fechas anteriores al cierre', () => {

        const cierre = crearCierre()

        expect(

            consultar({

                cierres: [cierre],

                fecha: '2026-01-10'

            })

        ).toEqual(cierre)

    })


    it('detecta un cierre posterior entre varios cierres', () => {

        const anterior = crearCierre({

            id: 1,

            fecha: '2026-01-10'

        })

        const posterior = crearCierre({

            id: 2,

            fecha: '2026-01-20'

        })

        expect(

            consultar({

                cierres: [anterior, posterior],

                fecha: '2026-01-15'

            })

        ).toEqual(posterior)

    })

})


// ==========================================
// INDEPENDENCIA ENTRE RUTAS
// ==========================================

describe('Independencia entre rutas', () => {

    it('ignora cierres de otras rutas', () => {

        const cierre = crearCierre({

            rutaId: 2

        })

        expect(

            consultar({

                cierres: [cierre],

                rutaId: 1

            })

        ).toBeNull()

    })


    it('distingue cierres de diferentes rutas', () => {

        const rutaUno = crearCierre({

            id: 1,

            rutaId: 1

        })

        const rutaDos = crearCierre({

            id: 2,

            rutaId: 2

        })

        expect(

            consultar({

                cierres: [rutaUno, rutaDos],

                rutaId: 2

            })

        ).toEqual(rutaDos)

    })


    it('acepta identificadores numéricos recibidos como texto', () => {

        const cierre = crearCierre({

            rutaId: 1

        })

        expect(

            consultar({

                cierres: [cierre],

                rutaId: '1'

            })

        ).toEqual(cierre)

    })

})


// ==========================================
// REAPERTURAS CONTABLES
// ==========================================

describe('Reaperturas contables', () => {

    it('permite operar en una jornada reabierta', () => {

        const cierre = crearCierre({

            reabiertoEn: '2026-01-16T10:00:00Z'

        })

        expect(

            consultar({

                cierres: [cierre]

            })

        ).toBeNull()

    })


    it('mantiene el bloqueo si existe otro cierre posterior vigente', () => {

        const reabierto = crearCierre({

            id: 1,

            fecha: '2026-01-15',

            reabiertoEn: '2026-01-16T10:00:00Z'

        })

        const vigente = crearCierre({

            id: 2,

            fecha: '2026-01-20'

        })

        expect(

            consultar({

                cierres: [reabierto, vigente],

                fecha: '2026-01-15'

            })

        ).toEqual(vigente)

    })


    it('permite operar cuando todos los cierres fueron reabiertos', () => {

        const cierres = [

            crearCierre({

                id: 1,

                fecha: '2026-01-15',

                reabiertoEn: '2026-01-22T10:00:00Z'

            }),

            crearCierre({

                id: 2,

                fecha: '2026-01-20',

                reabiertoEn: '2026-01-21T10:00:00Z'

            })

        ]

        expect(

            consultar({

                cierres,

                fecha: '2026-01-10'

            })

        ).toBeNull()

    })

})


// ==========================================
// ALCANCE DEL BLOQUEO
// ==========================================

describe('Alcance del bloqueo contable', () => {

    it('el alcance día ignora cierres posteriores', () => {

        const cierre = crearCierre({

            fecha: '2026-01-20'

        })

        expect(

            consultar({

                cierres: [cierre],

                fecha: '2026-01-15',

                alcance: 'dia'

            })

        ).toBeNull()

    })


    it('el alcance día bloquea la fecha exacta', () => {

        const cierre = crearCierre()

        expect(

            consultar({

                cierres: [cierre],

                alcance: 'dia'

            })

        ).toEqual(cierre)

    })


    it('el alcance desde incluye cierres posteriores', () => {

        const cierre = crearCierre({

            fecha: '2026-01-20'

        })

        expect(

            consultar({

                cierres: [cierre],

                fecha: '2026-01-15',

                alcance: 'desde'

            })

        ).toEqual(cierre)

    })

})


// ==========================================
// DATOS INVÁLIDOS
// ==========================================

describe('Protección ante datos inválidos', () => {

    it.each([

        null,

        0,

        -1,

        '',

        'abc'

    ])('rechaza una ruta inválida %s', rutaId => {

        expect(

            () => consultar({ rutaId })

        ).toThrow()

    })


    it('rechaza una fecha inválida', () => {

        expect(

            () => consultar({

                fecha: 'fecha-invalida'

            })

        ).toThrow()

    })


    it('rechaza una colección de cierres inválida', () => {

        expect(

            () => consultar({

                cierres: null

            })

        ).toThrow()

    })


    it('rechaza un alcance desconocido', () => {

        expect(

            () => consultar({

                alcance: 'desconocido'

            })

        ).toThrow()

    })

})
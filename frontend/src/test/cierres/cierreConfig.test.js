import {
    describe,
    it,
    expect
} from 'vitest'

import {

    ESTADOS_CIERRE,

    obtenerEstadoCierre,

    obtenerEstadoJornada,

    obtenerCierreVigente

} from '../../features/cierres/utils/cierreConfig'


const cierreVigente = {

    id: 2,

    ruta_id: 1,

    fecha: '2026-12-19',

    reabierto_en: null

}


const cierreReabierto = {

    id: 1,

    ruta_id: 1,

    fecha: '2026-12-19',

    reabierto_en: '2026-12-19T20:30:00.000Z'

}


describe('Estados de cierre', () => {


    it('identifica una jornada abierta', () => {

        expect(

            obtenerEstadoJornada([])

        ).toBe(ESTADOS_CIERRE.ABIERTO)

    })


    it('identifica un cierre vigente', () => {

        expect(

            obtenerEstadoCierre(cierreVigente)

        ).toBe(ESTADOS_CIERRE.CERRADO)

    })


    it('identifica un cierre reabierto', () => {

        expect(

            obtenerEstadoCierre(cierreReabierto)

        ).toBe(ESTADOS_CIERRE.REABIERTO)

    })


    it('identifica una jornada cerrada', () => {

        expect(

            obtenerEstadoJornada([
                cierreVigente
            ])

        ).toBe(ESTADOS_CIERRE.CERRADO)

    })


    it('identifica una jornada reabierta', () => {

        expect(

            obtenerEstadoJornada([
                cierreReabierto
            ])

        ).toBe(ESTADOS_CIERRE.REABIERTO)

    })


    it('prioriza el cierre vigente sobre uno reabierto', () => {

        expect(

            obtenerEstadoJornada([

                cierreReabierto,

                cierreVigente

            ])

        ).toBe(ESTADOS_CIERRE.CERRADO)

    })


    it('obtiene el registro vigente', () => {

        expect(

            obtenerCierreVigente([

                cierreReabierto,

                cierreVigente

            ])

        ).toEqual(cierreVigente)

    })


    it('devuelve null cuando no existe cierre vigente', () => {

        expect(

            obtenerCierreVigente([
                cierreReabierto
            ])

        ).toBeNull()

    })

})
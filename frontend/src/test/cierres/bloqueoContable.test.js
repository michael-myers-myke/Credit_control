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

const base = {

    rutaId: 1,

    fecha: '2025-01-15',

    alcance: 'dia'

}


const cierre = {

    ruta_id: 1,

    fecha: base.fecha,

    reabierto_en: null

}


// ==========================================
// RESTRICCIONES CONTABLES
// ==========================================

describe('Bloqueo contable de operaciones', () => {


    it.each([

        [

            'dia',

            {},

            true

        ],

        [

            'dia',

            { fecha: '2025-01-16' },

            false

        ],

        [

            'desde',

            { fecha: '2025-01-16' },

            true

        ],

        [

            'desde',

            { fecha: '2025-01-14' },

            false

        ],

        [

            'desde',

            { ruta_id: 2 },

            false

        ],

        [

            'dia',

            {

                reabierto_en:
                    '2025-01-16T10:00:00Z'

            },

            false

        ]

    ])(

        'alcance %s con %j',

        (alcance, cambios, esperado) => {


            const cierres = [

                {

                    ...cierre,

                    ...cambios

                }

            ]


            const resultado = buscarBloqueo({

                ...base,

                alcance,

                cierres

            })


            expect(

                Boolean(resultado)

            ).toBe(esperado)

        }

    )


    it('distingue un historial vacío de una consulta sin datos', () => {

        expect(

            buscarBloqueo({

                ...base,

                cierres: []

            })

        ).toBeNull()


        expect(() =>

            buscarBloqueo(base)

        ).toThrow()

    })

})
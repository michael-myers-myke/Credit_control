import {

    describe,

    expect,

    it,

    vi

} from 'vitest'

import {

    verificarCierresGasto

} from '../../features/gastos/utils/verificarCierreGasto'

import {

    hoyColombia

} from '../../features/gastos/utils/gastoConfig'


const fecha = '2025-01-15'


const base = {

    tipo: 'anulacion',

    rutaId: 1,

    fecha

}


const cierre = {

    ruta_id: 1,

    fecha,

    reabierto_en: null

}


const consultar = data => async () => ({

    isSuccess: true,

    fetchStatus: 'idle',

    data

})


describe('Restricciones contables de gastos', () => {


    it.each([

        [

            [],

            'PERMITIDO'

        ],

        [

            [cierre],

            'BLOQUEADO'

        ],

        [

            [

                {

                    ...cierre,

                    fecha: '2025-01-16'

                }

            ],

            'BLOQUEADO'

        ],

        [

            [

                {

                    ...cierre,

                    fecha: '2025-01-14'

                }

            ],

            'PERMITIDO'

        ],

        [

            [

                {

                    ...cierre,

                    ruta_id: 2

                }

            ],

            'PERMITIDO'

        ],

        [

            [

                {

                    ...cierre,

                    reabierto_en:
                        '2025-01-16T10:00:00Z'

                }

            ],

            'PERMITIDO'

        ],

        [

            undefined,

            'SIN_DATOS'

        ]

    ])(

        'anulación con %j',

        async (data, esperado) => {

            const resultado =
                await verificarCierresGasto({

                    ...base,

                    refetch: consultar(data)

                })


            expect(resultado).toBe(esperado)

        }

    )


    it('bloquea un gasto nuevo con cierre de hoy', async () => {

        const hoy = hoyColombia()


        const refetch = consultar([

            {

                ...cierre,

                fecha: hoy

            }

        ])


        const resultado =
            await verificarCierresGasto({

                ...base,

                tipo: 'registro',

                fecha: hoy,

                refetch

            })


        expect(resultado).toBe('BLOQUEADO')

    })


    it('detiene un registro con fecha anterior', async () => {

        const refetch = vi.fn()


        const resultado =
            await verificarCierresGasto({

                ...base,

                tipo: 'registro',

                refetch

            })


        expect(resultado).toBe('CAMBIO_FECHA')

        expect(refetch).not.toHaveBeenCalled()

    })


    it('detiene la operación si falla la consulta', async () => {

        const refetch = vi.fn()
            .mockRejectedValue(
                new Error('Red')
            )


        const resultado =
            await verificarCierresGasto({

                ...base,

                refetch

            })


        expect(resultado).toBe('SIN_DATOS')

    })

})
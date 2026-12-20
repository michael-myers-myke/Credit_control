import {

    describe,

    expect,

    it,

    vi

} from 'vitest'

import {
    obtenerFechaColombia
} from '../../features/caja/utils/cajaConfig'

import {
    verificarJornadaPago
} from '../../features/pagos/utils/verificarJornadaPago'


const fecha = obtenerFechaColombia()


const cierre = {

    ruta_id: 1,

    fecha,

    reabierto_en: null

}


describe('Verificación contable de pagos', () => {


    it.each([

        [

            [],

            'idle',

            'ABIERTA'

        ],

        [

            [cierre],

            'idle',

            'CERRADA'

        ],

        [

            [

                {

                    ...cierre,

                    reabierto_en:
                        '2025-01-01T15:00:00Z'

                }

            ],

            'idle',

            'ABIERTA'

        ],

        [

            undefined,

            'idle',

            'SIN_DATOS'

        ],

        [

            [],

            'paused',

            'SIN_DATOS'

        ]

    ])(

        'consulta %j en estado %s',

        async (data, fetchStatus, esperado) => {


            const refetch = async () => ({

                isSuccess: true,

                fetchStatus,

                data

            })


            const resultado =
                await verificarJornadaPago({

                    rutaId: 1,

                    fecha,

                    refetch

                })


            expect(resultado).toBe(esperado)

        }

    )


    it('detiene el registro ante un error de red', async () => {

        const refetch = vi.fn()
            .mockRejectedValue(
                new Error('Red')
            )


        const resultado =
            await verificarJornadaPago({

                rutaId: 1,

                fecha,

                refetch

            })


        expect(resultado).toBe('SIN_DATOS')

    })


    it('rechaza una fecha anterior sin consultar', async () => {

        const refetch = vi.fn()


        const resultado =
            await verificarJornadaPago({

                rutaId: 1,

                fecha: '2000-01-01',

                refetch

            })


        expect(resultado).toBe('CAMBIO_FECHA')

        expect(refetch).not.toHaveBeenCalled()

    })

})
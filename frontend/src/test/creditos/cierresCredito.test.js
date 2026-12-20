import {
    expect,
    it,
    vi
} from 'vitest'

import {
    fechaAnulacion,
    validarCierreCredito
} from '../../features/creditos/utils/cierresCredito'

import {
    obtenerFechaColombia
} from '../../features/caja/utils/cajaConfig'


const fecha = '2026-01-10'


const consulta = (
    data,
    fetchStatus = 'idle'
) => ({

    permitido: true,

    refetch: async () => ({

        isSuccess: true,

        fetchStatus,

        data

    })

})


const cierre = {

    ruta_id: 2,

    fecha: '2026-01-11',

    reabierto_en: null

}


// ==========================================
// FECHAS CONTABLES
// ==========================================

it('selecciona la fecha según el motivo', () => {

    expect(

        fechaAnulacion(
            'error_registro',
            fecha
        )

    ).toBe(fecha)


    expect(

        fechaAnulacion(
            'devolucion_completa',
            fecha
        )

    ).toBe(obtenerFechaColombia())


    expect(

        fechaAnulacion('', fecha)

    ).toBeNull()

})


// ==========================================
// CIERRES VIGENTES
// ==========================================

it.each([fecha, cierre.fecha])(

    'bloquea desde %s',

    async dia => {

        await expect(

            validarCierreCredito(
                consulta([cierre]),
                2,
                dia
            )

        ).rejects.toThrow(/vigente/)

    }

)


// ==========================================
// CIERRES QUE NO AFECTAN LA OPERACIÓN
// ==========================================

it(
    'ignora otra ruta, cierres anteriores y reaperturas',

    async () => {

        const datos = [

            {
                ...cierre,
                ruta_id: 3
            },

            {
                ...cierre,
                fecha: '2026-01-09'
            },

            {
                ...cierre,
                reabierto_en: '2026-01-12'
            }

        ]


        await expect(

            validarCierreCredito(
                consulta(datos),
                2,
                fecha
            )

        ).resolves.toBeUndefined()

    }
)


// ==========================================
// CONSULTA NO DISPONIBLE
// ==========================================

it('impide enviar con consulta pausada', async () => {

    await expect(

        validarCierreCredito(
            consulta([], 'paused'),
            2,
            fecha
        )

    ).rejects.toThrow(/consultar/)

})


// ==========================================
// CAMBIO DE FECHA EN COLOMBIA
// ==========================================

it('detecta el cambio de día', async () => {

    vi.useFakeTimers()

    try {

        vi.setSystemTime(
            new Date('2026-01-11T05:01:00Z')
        )

        await expect(

            validarCierreCredito(

                consulta([]),

                2,

                fecha,

                'devolucion_completa'

            )

        ).rejects.toThrow(/Cambió/)

    } finally {

        vi.useRealTimers()

    }

})
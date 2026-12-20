import {

    afterEach,

    describe,

    expect,

    it,

    vi

} from 'vitest'

import {

    fechaAnulacion,

    validarCierreCredito

} from '../../features/creditos/utils/cierresCredito'

import {

    buscarBloqueo

} from '../../features/cierres/utils/bloqueoContable'


// ==========================================
// CONFIGURACIÓN
// ==========================================

const rutaId = 1

const fecha = '2026-01-15'


const cierreVigente = {

    id: 1,

    ruta_id: rutaId,

    fecha,

    reabierto_en: null

}


const respuestaExitosa = cierres => ({

    isSuccess: true,

    fetchStatus: 'idle',

    data: cierres

})


const crearBloqueo = ({

    permitido = true,

    cierres = []

} = {}) => ({

    permitido,

    refetch: vi.fn().mockResolvedValue(

        respuestaExitosa(cierres)

    )

})


afterEach(() => {

    vi.useRealTimers()

    vi.restoreAllMocks()

})


// ==========================================
// REGISTRO DE CRÉDITOS
// ==========================================

describe('Integración de cierres con Créditos', () => {

    it('permite registrar un crédito sin cierres', async () => {

        const bloqueo = crearBloqueo()

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).resolves.toBeUndefined()


        expect(

            bloqueo.refetch

        ).toHaveBeenCalledTimes(1)

    })


    it('consulta nuevamente los cierres antes de confirmar', async () => {

        const bloqueo = crearBloqueo()

        await validarCierreCredito(

            bloqueo,

            rutaId,

            fecha

        )

        expect(

            bloqueo.refetch

        ).toHaveBeenCalledWith({

            throwOnError: true

        })

    })


    it('impide registrar si la operación ya está bloqueada', async () => {

        const bloqueo = crearBloqueo({

            permitido: false

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow()


        expect(

            bloqueo.refetch

        ).not.toHaveBeenCalled()

    })

})


// ==========================================
// CIERRES CONCURRENTES
// ==========================================

describe('Cierres concurrentes', () => {

    it('detecta un cierre realizado después de abrir el formulario', async () => {

        const bloqueoInicial = buscarBloqueo({

            cierres: [],

            rutaId,

            fecha,

            alcance: 'desde'

        })

        expect(bloqueoInicial).toBeNull()


        const bloqueo = crearBloqueo({

            permitido: true,

            cierres: [cierreVigente]

        })


        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow(/vigente/)

    })


    it('detecta un cierre posterior realizado por otro usuario', async () => {

        const bloqueo = crearBloqueo({

            cierres: [

                {

                    ...cierreVigente,

                    fecha: '2026-01-20'

                }

            ]

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow(/2026-01-20/)

    })


    it('permite continuar si el cierre consultado fue reabierto', async () => {

        const bloqueo = crearBloqueo({

            cierres: [

                {

                    ...cierreVigente,

                    reabierto_en: '2026-01-16T12:00:00Z'

                }

            ]

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).resolves.toBeUndefined()

    })

})


// ==========================================
// ERRORES DE CONEXIÓN
// ==========================================

describe('Errores al consultar cierres', () => {

    it('impide continuar si falla la conexión', async () => {

        const bloqueo = crearBloqueo()

        bloqueo.refetch.mockRejectedValue(

            new Error('Network Error')

        )

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow(/consultar los cierres/)

    })


    it('impide continuar con una respuesta fallida', async () => {

        const bloqueo = crearBloqueo()

        bloqueo.refetch.mockResolvedValue({

            isSuccess: false,

            fetchStatus: 'idle',

            data: []

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow(/consultar los cierres/)

    })


    it('impide continuar mientras la consulta sigue ejecutándose', async () => {

        const bloqueo = crearBloqueo()

        bloqueo.refetch.mockResolvedValue({

            isSuccess: true,

            fetchStatus: 'fetching',

            data: []

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow(/consultar los cierres/)

    })


    it('impide continuar con datos inválidos del servidor', async () => {

        const bloqueo = crearBloqueo()

        bloqueo.refetch.mockResolvedValue(

            respuestaExitosa(null)

        )

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fecha

            )

        ).rejects.toThrow()

    })

})


// ==========================================
// ANULACIONES DE CRÉDITOS
// ==========================================

describe('Consistencia temporal de anulaciones', () => {

    it('bloquea un error de registro con desembolso cerrado', async () => {

        const fechaAfectada = fechaAnulacion(

            'error_registro',

            '2026-01-10'

        )

        const bloqueo = crearBloqueo({

            cierres: [cierreVigente]

        })

        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fechaAfectada,

                'error_registro'

            )

        ).rejects.toThrow(/vigente/)

    })


    it('permite una devolución actual con desembolso histórico cerrado', async () => {

        vi.useFakeTimers()

        vi.setSystemTime(

            new Date('2026-01-20T15:00:00Z')

        )


        const fechaAfectada = fechaAnulacion(

            'devolucion_completa',

            '2026-01-10'

        )


        expect(fechaAfectada).toBe('2026-01-20')


        const bloqueo = crearBloqueo({

            cierres: [cierreVigente]

        })


        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fechaAfectada,

                'devolucion_completa'

            )

        ).resolves.toBeUndefined()

    })


    it('bloquea una devolución cuando la jornada actual está cerrada', async () => {

        vi.useFakeTimers()

        vi.setSystemTime(

            new Date('2026-01-15T15:00:00Z')

        )


        const fechaAfectada = fechaAnulacion(

            'devolucion_completa',

            '2026-01-10'

        )


        const bloqueo = crearBloqueo({

            cierres: [cierreVigente]

        })


        await expect(

            validarCierreCredito(

                bloqueo,

                rutaId,

                fechaAfectada,

                'devolucion_completa'

            )

        ).rejects.toThrow(/vigente/)

    })

})
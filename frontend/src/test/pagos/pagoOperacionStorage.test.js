import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from 'vitest'


vi.mock(
    '../../features/pagos/utils/pagoOperacionUtils',

    async importOriginal => ({

        ...await importOriginal(),

        PAGOS_REGISTRO_QA_MODE: true

    })
)


import {

    obtenerStorageKey,

    obtenerOperacionPendiente,

    guardarOperacionPendiente,

    validarOperacionActual,

    eliminarOperacionPendiente,

    ejecutarConBloqueoOperacion

} from '../../features/pagos/utils/pagoOperacionStorage'


const USUARIO_ID = 1

const OTRO_USUARIO_ID = 2

const UUID =
    '12345678-1234-4234-8234-123456789abc'

const OTRO_UUID =
    '12345678-1234-4234-8234-123456789def'


const DATOS = {

    cuota_id: 10,

    monto: '15000.00',

    metodo_pago: 'efectivo',

    saldo_esperado: '48000.00'

}


const guardarOperacion = () => {

    return guardarOperacionPendiente({

        usuarioId: USUARIO_ID,

        idempotencyKey: UUID,

        datos: DATOS

    })

}


describe('Almacenamiento de operaciones de pago', () => {

    beforeEach(() => {

        vi.stubEnv(
            'VITE_API_URL',
            'http://localhost:3001/api'
        )

        vi.stubEnv('DEV', true)

        localStorage.clear()

    })


    afterEach(() => {

        localStorage.clear()

        vi.unstubAllEnvs()

        vi.unstubAllGlobals()

    })


    it('devuelve null cuando no existe una operación', () => {

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toBeNull()

    })


    it('guarda una operación de versión 2', () => {

        const operacion = guardarOperacion()

        expect(operacion.version).toBe(2)

        expect(operacion.usuarioId).toBe(USUARIO_ID)

        expect(operacion.idempotencyKey).toBe(UUID)

        expect(operacion.datos).toEqual(DATOS)

    })


    it('recupera exactamente los datos originales', () => {

        const original = guardarOperacion()

        const recuperada =
            obtenerOperacionPendiente(USUARIO_ID)

        expect(recuperada).toEqual(original)

    })


    it('impide reemplazar una operación pendiente', () => {

        guardarOperacion()

        expect(() =>

            guardarOperacionPendiente({

                usuarioId: USUARIO_ID,

                idempotencyKey: OTRO_UUID,

                datos: DATOS

            })

        ).toThrow(
            'Ya existe una operación pendiente'
        )

        expect(

            obtenerOperacionPendiente(
                USUARIO_ID
            ).idempotencyKey

        ).toBe(UUID)

    })


    it('aísla las operaciones de diferentes usuarios', () => {

        guardarOperacion()

        expect(

            obtenerOperacionPendiente(
                OTRO_USUARIO_ID
            )

        ).toBeNull()

    })


    it('aísla las operaciones de diferentes entornos', () => {

        guardarOperacion()

        vi.stubEnv(
            'VITE_API_URL',
            'http://localhost:4000/api'
        )

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toBeNull()

    })


    it('rechaza contenido JSON inválido', () => {

        localStorage.setItem(

            obtenerStorageKey(USUARIO_ID),

            '{json-invalido'

        )

        expect(() =>

            obtenerOperacionPendiente(USUARIO_ID)

        ).toThrow(
            'No fue posible recuperar la operación'
        )

    })


    it('rechaza operaciones con estructura inválida', () => {

        localStorage.setItem(

            obtenerStorageKey(USUARIO_ID),

            JSON.stringify({
                version: 99
            })

        )

        expect(() =>

            obtenerOperacionPendiente(USUARIO_ID)

        ).toThrow(
            'La operación almacenada contiene datos inválidos'
        )

    })


    it('recupera operaciones históricas de versión 1', () => {

        const historica = {

            version: 1,

            usuarioId: USUARIO_ID,

            idempotencyKey: UUID,

            creadaEn: new Date().toISOString(),

            datos: {

                cuota_id: 10,

                monto: '15000.00',

                metodo_pago: 'efectivo'

            }

        }

        localStorage.setItem(

            obtenerStorageKey(USUARIO_ID),

            JSON.stringify(historica)

        )

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toEqual(historica)

    })


    it('rechaza un saldo esperado inferior al monto', () => {

        expect(() =>

            guardarOperacionPendiente({

                usuarioId: USUARIO_ID,

                idempotencyKey: UUID,

                datos: {

                    ...DATOS,

                    saldo_esperado: '10000.00'

                }

            })

        ).toThrow(
            'No fue posible preparar la operación'
        )

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toBeNull()

    })


    it('detecta modificaciones en el saldo original', () => {

        const original = guardarOperacion()

        const modificada = {

            ...original,

            datos: {

                ...original.datos,

                saldo_esperado: '50000.00'

            }

        }

        expect(() =>

            validarOperacionActual(modificada)

        ).toThrow(
            'La operación pendiente cambió'
        )

    })


    it('impide eliminar una operación con UUID diferente', () => {

        const original = guardarOperacion()

        expect(() =>

            eliminarOperacionPendiente({

                ...original,

                idempotencyKey: OTRO_UUID

            })

        ).toThrow(
            'La operación pendiente cambió'
        )

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toEqual(original)

    })


    it('elimina únicamente la operación original', () => {

        const original = guardarOperacion()

        eliminarOperacionPendiente(original)

        expect(

            obtenerOperacionPendiente(USUARIO_ID)

        ).toBeNull()

    })


    it('protege los datos recuperados contra modificaciones', () => {

        const operacion = guardarOperacion()

        expect(

            Object.isFrozen(operacion)

        ).toBe(true)

        expect(

            Object.isFrozen(operacion.datos)

        ).toBe(true)

    })


    it('ejecuta la operación cuando obtiene el bloqueo', async () => {

        const callback =
            vi.fn().mockResolvedValue('correcto')

        const request = vi.fn(

            async (_nombre, _opciones, ejecutar) =>

                ejecutar({ name: 'lock' })

        )

        vi.stubGlobal('navigator', {

            locks: { request }

        })

        const resultado =
            await ejecutarConBloqueoOperacion(

                USUARIO_ID,

                callback

            )

        expect(resultado).toBe('correcto')

        expect(callback).toHaveBeenCalledTimes(1)

        expect(request).toHaveBeenCalledWith(

            `${obtenerStorageKey(USUARIO_ID)}:lock`,

            {

                mode: 'exclusive',

                ifAvailable: true

            },

            expect.any(Function)

        )

    })


    it('bloquea la operación cuando otra pestaña tiene el bloqueo', async () => {

        const callback = vi.fn()

        vi.stubGlobal('navigator', {

            locks: {

                request: async (
                    _nombre,
                    _opciones,
                    ejecutar
                ) => ejecutar(null)

            }

        })

        await expect(

            ejecutarConBloqueoOperacion(

                USUARIO_ID,

                callback

            )

        ).rejects.toThrow(
            'Otra pestaña está procesando una operación'
        )

        expect(callback).not.toHaveBeenCalled()

    })

})
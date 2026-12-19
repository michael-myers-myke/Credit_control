import {
    describe,
    it,
    expect
} from 'vitest'

import {

    esResultadoInciertoCaja,

    obtenerErrorCaja

} from '../../features/caja/utils/cajaErrors'


describe('Errores de operaciones de caja', () => {


    it('considera incierto un error de red', () => {

        const error = new Error('Network Error')

        expect(
            esResultadoInciertoCaja(error)
        ).toBe(true)

    })


    it('considera incierto un timeout HTTP', () => {

        const error = {

            response: {
                status: 408
            }

        }

        expect(
            esResultadoInciertoCaja(error)
        ).toBe(true)

    })


    it('considera incierto un error interno', () => {

        const error = {

            response: {
                status: 500
            }

        }

        expect(
            esResultadoInciertoCaja(error)
        ).toBe(true)

    })


    it('considera incierto un servicio no disponible', () => {

        const error = {

            response: {
                status: 503
            }

        }

        expect(
            esResultadoInciertoCaja(error)
        ).toBe(true)

    })


    it('identifica un rechazo de negocio', () => {

        const error = {

            response: {
                status: 409
            }

        }

        expect(
            esResultadoInciertoCaja(error)
        ).toBe(false)

    })


    it('conserva el mensaje de saldo insuficiente', () => {

        const error = {

            response: {

                status: 400,

                data: {
                    message: 'Saldo insuficiente'
                }

            }

        }

        expect(
            obtenerErrorCaja(error)
        ).toBe('Saldo insuficiente')

    })


    it('identifica una sesión expirada', () => {

        const error = {

            response: {
                status: 401
            }

        }

        expect(
            obtenerErrorCaja(error)
        ).toContain('sesión')

    })


    it('identifica permisos insuficientes', () => {

        const error = {

            response: {
                status: 403
            }

        }

        expect(
            obtenerErrorCaja(error)
        ).toContain('permisos')

    })


    it('identifica una ruta no disponible', () => {

        const error = {

            response: {
                status: 404
            }

        }

        expect(
            obtenerErrorCaja(error)
        ).toContain('ruta')

    })


    it('solicita revisar el historial ante un resultado incierto', () => {

        const error = new Error('Network Error')

        expect(
            obtenerErrorCaja(error)
        ).toContain('historial')

    })

})
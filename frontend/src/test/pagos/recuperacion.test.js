import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PagoFormModal } from '../../features/pagos/components/PagoFormModal'

const mocks = vi.hoisted(() => ({
    verificar: vi.fn(), registrar: vi.fn(), eliminar: vi.fn(), cerrar: vi.fn()
}))
vi.mock('../../hooks/useAuth', () => ({
    useAuth: () => ({ usuario: { id: 7 }, sessionId: 'prueba' })
}))
vi.mock('../../features/cierres/hooks/useBloqueoContable', () => ({
    useBloqueoContable: () => ({ permitido: false })
}))
vi.mock('../../api/axiosClient', () => ({
    capturarSesionSolicitud: () => ({ usuarioId: 7 }),
    validarSesionSolicitud: vi.fn()
}))
vi.mock('../../features/pagos/hooks/usePagoMutations', () => ({
    useRegistrarPago: () => ({ mutateAsync: mocks.registrar }),
    useVerificarOperacionPago: () => ({ mutateAsync: mocks.verificar })
}))
vi.mock('../../features/pagos/utils/pagoOperacionStorage', () => ({
    ejecutarConBloqueoOperacion: (_, ejecutar) => ejecutar(),
    validarOperacionActual: vi.fn(),
    eliminarOperacionPendiente: mocks.eliminar
}))
vi.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({ invalidateQueries: async () => {} })
}))

const operacion = {
    usuarioId: 7, version: 2, idempotencyKey: '12345678-1234-4234-8234-123456789abc',
    datos: { cuota_id: 5, monto: '10.00', metodo_pago: 'efectivo', saldo_esperado: '10.00' }
}
const boton = texto => [...document.querySelectorAll('button')]
    .find(elemento => elemento.textContent.trim() === texto)

let root
beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    root = createRoot(document.body.appendChild(document.createElement('div')))
    await act(async () => root.render(createElement(PagoFormModal, {
        usuarioId: 7, operacionRecuperada: operacion, onClose: mocks.cerrar
    })))
})
afterEach(async () => {
    await act(async () => root.unmount())
    document.body.replaceChildren()
    delete HTMLDialogElement.prototype.showModal
    delete HTMLDialogElement.prototype.close
})

test('verifica el pago original sin cobrar de nuevo y permite cerrar la confirmación', async () => {
    mocks.verificar.mockResolvedValueOnce({ estado: 'registrada', pago: { id: 3, monto: '10.00' } })
    await act(async () => boton('Verificar operación').click())
    expect(mocks.verificar).toHaveBeenCalledWith(expect.objectContaining(operacion))
    expect(mocks.registrar).not.toHaveBeenCalled()
    expect(mocks.eliminar).toHaveBeenCalledWith(operacion)
    expect(document.body.textContent).toContain('Pago confirmado correctamente')
    boton('Cerrar').click()
    expect(mocks.cerrar).toHaveBeenCalledOnce()
})

test('permite resolver más tarde sin eliminar la operación pendiente', async () => {
    mocks.verificar.mockResolvedValueOnce({ estado: 'pendiente' })
    await act(async () => boton('Verificar operación').click())
    expect(document.body.textContent).toContain('todavía está pendiente')
    boton('Resolver más tarde').click()
    expect(mocks.cerrar).toHaveBeenCalledOnce()
    expect(mocks.registrar).not.toHaveBeenCalled()
    expect(mocks.eliminar).not.toHaveBeenCalled()
})

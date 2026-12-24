import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CreditoFormModal } from '../../features/creditos/components/CreditoFormModal'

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
    validarIdentidadSolicitud: () => 'token-qa',
    validarSesionSolicitud: vi.fn()
}))
vi.mock('../../features/creditos/hooks/useCreditoMutations', () => ({
    useVistaPreviaCredito: () => ({}),
    useCrearCreditoSimulado: () => ({}),
    useRegistrarCreditoQA: () => ({ mutateAsync: mocks.registrar }),
    useVerificarOperacionCredito: () => ({ mutateAsync: mocks.verificar })
}))
vi.mock('../../features/creditos/utils/creditoOperacionStorage', () => ({
    ejecutarConBloqueoOperacion: (_, ejecutar) => ejecutar(),
    obtenerOperacionPendiente: () => operacion, guardarOperacionPendiente: vi.fn(),
    eliminarOperacionPendiente: mocks.eliminar
}))
vi.mock('@tanstack/react-query', () => ({
    useQueryClient: () => ({ invalidateQueries: async () => {} })
}))

const operacion = {
    usuarioId: 7, version: 2, idempotencyKey: '12345678-1234-4234-8234-123456789abc',
    datos: { cliente_id: 5, monto: '10.00', tasa_interes: '10.00', num_cuotas: 3,
        periodicidad: 'semanal', fecha_desembolso: '2024-11-11' }
}
const boton = texto => [...document.querySelectorAll('button')]
    .find(elemento => elemento.textContent.trim() === texto)

let root
beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    root = createRoot(document.body.appendChild(document.createElement('div')))
    await act(async () => root.render(createElement(CreditoFormModal, {
        isOpen: true, cliente: { id: 5 }, operacionRecuperada: operacion, onClose: mocks.cerrar
    })))
})
afterEach(async () => {
    await act(async () => root.unmount())
    document.body.replaceChildren()
    delete HTMLDialogElement.prototype.showModal
    delete HTMLDialogElement.prototype.close
})

vi.mock('../../features/creditos/utils/creditoConfig', () => ({
    CREDITOS_DEMO_MODE: false, CREDITOS_QA_CONFIG: {},
    CREDITOS_PREVIEW_QA_MODE: true, CREDITOS_REGISTRO_QA_MODE: true
}))

test('descarta solo tras volver a verificar la ausencia del crédito', async () => {
    mocks.verificar.mockResolvedValue({ estado: 'no_registrada' })
    await act(async () => boton('Verificar operación').click())
    expect(mocks.eliminar).not.toHaveBeenCalled()
    await act(async () => boton('Descartar intento').click())
    expect(mocks.verificar).toHaveBeenCalledTimes(2)
    expect(mocks.eliminar).toHaveBeenCalledWith({ usuarioId: 7, idempotencyKey: operacion.idempotencyKey })
    expect(mocks.cerrar).toHaveBeenCalledOnce()
    expect(mocks.registrar).not.toHaveBeenCalled()
})

test('ante una verificación incierta conserva el intento sin volver a registrar', async () => {
    mocks.verificar.mockResolvedValueOnce({ estado: 'no_registrada' })
        .mockResolvedValueOnce({ estado: 'no_verificable' })
    await act(async () => boton('Verificar operación').click())
    await act(async () => boton('Descartar intento').click())
    expect(boton('Descartar intento')).toBeUndefined()
    expect(mocks.eliminar).not.toHaveBeenCalled()
    expect(mocks.registrar).not.toHaveBeenCalled()
})

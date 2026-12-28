import { expect, test, vi } from 'vitest'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { ClientesTable } from '../../features/clientes/components/ClientesTable'

test('distingue homónimos y restringe las acciones para clientes deshabilitados', () => {
    const contenedor = document.createElement('div')
    const root = createRoot(contenedor)
    const clientes = [
        { id: 1, nombre: 'Ana', documento: '001', ruta_activa: true, activo: true },
        { id: 2, nombre: 'Ana', documento: '002', ruta_activa: true, activo: false }
    ]
    const cambiar = vi.fn()
    const mostrar = onChangeStatus => flushSync(() => root.render(createElement(ClientesTable, {
        clientes, canManage: true, onEdit: vi.fn(), onCreateCredit: vi.fn(), onChangeStatus
    })))
    try {
        mostrar(undefined)
        expect(contenedor.textContent).not.toMatch(/Deshabilitar|Reactivar/)
        mostrar(cambiar)
        contenedor.querySelector('[aria-label="Deshabilitar a Ana, documento 001"]').click()
        expect(cambiar).toHaveBeenCalledWith(clientes[0])
        const reactivar = contenedor.querySelector('[aria-label="Reactivar a Ana, documento 002"]')
        expect(reactivar.closest('tr').querySelectorAll('button:disabled').length).toBeGreaterThanOrEqual(2)
        reactivar.click()
        expect(cambiar).toHaveBeenLastCalledWith(clientes[1])
    } finally {
        root.unmount()
    }
})

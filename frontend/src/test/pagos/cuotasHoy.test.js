import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { usePagosFilters } from '../../features/pagos/hooks/usePagosFilters'
import { createElement } from 'react'
import { expect, test } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { CuotasPendientesTable } from '../../features/pagos/components/CuotasPendientesTable'

test('la tabla marca solo las 15 cuotas que vencen hoy', () => {
    const cuotas = Array.from({ length: 17 }, (_, i) => ({
        cuota_id: i + 1,
        cliente: `Cliente ${i + 1}`,
        fecha_vencimiento: i < 15 ? '2026-01-15' : i === 15 ? '2026-01-14' : '2026-01-16',
        vence_hoy: i < 15,
        estado_consulta: i === 15 ? 'mora' : 'pendiente'
    }))
    const vista = document.createElement('div')
    vista.innerHTML = renderToStaticMarkup(createElement(CuotasPendientesTable, { cuotas }))
    const filas = [...vista.querySelectorAll('tbody tr')]
    expect(filas).toHaveLength(17)
    filas.forEach((fila, i) => {
        expect(fila.textContent.includes('Hoy')).toBe(i < 15)
    })
})

test('los filtros distinguen hoy, mora y próximas sin perder la búsqueda', () => {
    const cuotas = [
        { cliente: 'Ana', vence_hoy: true, estado_consulta: 'pendiente' },
        { cliente: 'Juan', vence_hoy: false, estado_consulta: 'mora' },
        { cliente: 'Sara', vence_hoy: false, estado_consulta: 'pendiente' }
    ]
    let filtros
    function Prueba() {
        filtros = usePagosFilters(cuotas)
        return null
    }
    const root = createRoot(document.createElement('div'))
    try {
        flushSync(() => root.render(createElement(Prueba)))
        for (const [i, estado] of ['hoy', 'mora', 'proximas'].entries()) {
            flushSync(() => filtros.setStatus(estado))
            expect(filtros.filteredRegistros).toEqual([cuotas[i]])
        }
        flushSync(() => filtros.setSearch('Ana'))
        expect(filtros.filteredRegistros).toEqual([])
        flushSync(() => filtros.setStatus('hoy'))
        expect(filtros.filteredRegistros).toEqual([cuotas[0]])
        flushSync(filtros.clearFilters)
        expect(filtros.filteredRegistros).toEqual(cuotas)
    } finally {
        root.unmount()
    }
})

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

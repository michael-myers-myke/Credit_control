import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { CreditoPreview } from '../../features/creditos/components/CreditoPreview'
import { formatMonto } from '../../features/creditos/utils/creditoFormatters'

const mostrar = (ultima, isDemo = false) => {
    const datos = {
        monto: '100000.00', tasa_interes: '10.00', num_cuotas: 3,
        periodicidad: 'semanal', fecha_desembolso: '2024-02-22'
    }
    const preview = {
        ...datos, intereses: '10000.00', total_credito: '110000.00',
        valor_cuota: '36666.66',
        cuotas: ['2024-02-29', '2024-03-07', '2024-03-14'].map((fecha, i) => ({
            numero_cuota: i + 1, fecha_vencimiento: fecha,
            valor: i === 2 ? ultima : '36666.66'
        }))
    }
    const vista = document.createElement('div')
    vista.innerHTML = renderToStaticMarkup(createElement(CreditoPreview, { datos, preview, isDemo }))
    return vista
}

test('explica el ajuste con el importe y el vencimiento de la última cuota', () => {
    const aviso = [...mostrar('36666.68').querySelectorAll('p')]
        .find(p => p.textContent.includes('ajuste de redondeo'))
    expect(aviso.textContent).toContain(formatMonto('36666.68'))
    expect(aviso.textContent).toContain('14/03/2024')
})

test('omite el aviso con cuotas iguales o datos de demostración', () => {
    expect(mostrar('36666.66').textContent).not.toContain('ajuste de redondeo')
    expect(mostrar('36666.68', true).textContent).not.toContain('ajuste de redondeo')
})

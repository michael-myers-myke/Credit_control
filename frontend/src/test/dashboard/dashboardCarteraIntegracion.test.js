import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import Saldo from '../../features/dashboard/components/DashboardSaldo'
import Salud from '../../features/dashboard/components/DashboardSaludCartera'


// ==========================================
// Datos de prueba
// ==========================================

function vista(cambios = {}, admin = true) {
  const general = {
    creditosActivos: 13,
    creditosAlDia: 12,
    creditosEnMora: 1,

    saldoPendiente: '3840667.00',
    capitalPendiente: '2892667.00',
    montoVencido: '48000.00',

    ...cambios,
  }

  const cartera = {
    actual: {
      corte: '2026-12-22',
      general,
    },
  }

  const leer = componente =>
    renderToStaticMarkup(
      createElement(componente, {
        cartera,
        admin,
      }),
    )
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  return {
    tarjeta: leer(Saldo),
    salud: leer(Salud),
  }
}


// ==========================================
// Coherencia de indicadores financieros
// ==========================================

test(
  'el total incluye capital e intereses y cuenta la mora una sola vez',
  () => {
    const { tarjeta, salud } = vista()

    expect(tarjeta).toMatch(
      /Cartera pendiente \$\s*3\.840\.667/,
    )

    expect(salud).toMatch(
      /Capital pendiente \$\s*2\.892\.667/,
    )

    expect(salud).toMatch(
      /Intereses pendientes \$\s*948\.000/,
    )

    expect(salud).toMatch(
      /Monto vencido \$\s*48\.000/,
    )

    expect(salud).toMatch(
      /7,69\s*%/,
    )
  },
)


// ==========================================
// Independencia del monto vencido
// ==========================================

test(
  'un cambio solo en lo vencido conserva el saldo y los intereses',
  () => {
    const { tarjeta, salud } = vista({
      montoVencido: '60000.00',
    })

    expect(tarjeta).toBe(
      vista().tarjeta,
    )

    expect(salud).toMatch(
      /Intereses pendientes \$\s*948\.000/,
    )

    expect(salud).toMatch(
      /Monto vencido \$\s*60\.000/,
    )
  },
)


// ==========================================
// Información financiera inexistente
// ==========================================

test(
  'un saldo ausente deja los intereses sin calcular',
  () => {
    const { tarjeta, salud } = vista({
      saldoPendiente: null,
    })

    expect(tarjeta).toContain(
      'Saldo no disponible',
    )

    expect(salud).toContain(
      'Intereses pendientes —',
    )
  },
)


// ==========================================
// Restricciones del cobrador
// ==========================================

test(
  'el cobrador conserva los conteos sin ver importes',
  () => {
    const { tarjeta, salud } = vista(
      {},
      false,
    )

    expect(tarjeta).toBe('')

    expect(salud).toContain(
      'En mora · 1',
    )

    expect(salud).not.toContain('$')
  },
)
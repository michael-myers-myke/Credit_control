import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import Salud from '../../features/dashboard/components/DashboardSaludCartera'


// ==========================================
// Datos de prueba
// ==========================================

function vista(cambios = {}, admin = true) {
  const general = {
    creditosActivos: 4,
    creditosAlDia: 3,
    creditosEnMora: 1,

    saldoPendiente: '42000.00',
    capitalPendiente: '2000.00',
    montoVencido: '5000.00',

    rangos: {
      '1_7': 1,
      '8_15': 0,
      '16_30': 0,
      mas_30: 0,
    },

    ...cambios,
  }

  const cartera = {
    actual: {
      corte: '2026-01-31',
      general,
    },
  }

  return renderToStaticMarkup(
    createElement(Salud, {
      cartera,
      admin,
    }),
  )
}


// ==========================================
// Información operativa
// ==========================================

test(
  'muestra el corte y la mora por cantidad de créditos',
  () => {
    expect(vista()).toContain('31/01/2026')

    expect(vista()).toMatch(/25,00\s*%/)

    expect(vista()).toContain('Más de 30 días')
  },
)


// ==========================================
// Información financiera
// ==========================================

test(
  'separa los intereses sin sumar lo vencido',
  () => {
    expect(vista()).toContain('40.000')

    expect(vista()).toContain('5.000')
  },
)


// ==========================================
// Permisos
// ==========================================

test(
  'el cobrador solo ve datos operativos en esta sección',
  () => {
    const html = vista({}, false)

    expect(html).toContain('En mora')

    expect(html).not.toContain('40.000')

    expect(html).not.toContain('Monto vencido')
  },
)


// ==========================================
// Cartera sin créditos
// ==========================================

test(
  'sin créditos no muestra un porcentaje',
  () => {
    const html = vista({
      creditosActivos: 0,
      creditosAlDia: 0,
      creditosEnMora: 0,
    })

    expect(html).toContain('Sin créditos activos')

    expect(html).not.toContain('%')
  },
)


// ==========================================
// Cartera saludable
// ==========================================

test(
  'reconoce una cartera al día',
  () => {
    const html = vista({
      creditosAlDia: 4,
      creditosEnMora: 0,
    })

    expect(html).toContain('Todos los créditos')
  },
)


// ==========================================
// Información incompleta
// ==========================================

test(
  'evita inventar datos ausentes',
  () => {
    expect(
      vista({
        creditosAlDia: null,
      }),
    ).toContain('no disponible')

    expect(
      vista({
        capitalPendiente: null,
      }),
    ).not.toContain('40.000')

    expect(
      renderToStaticMarkup(
        createElement(Salud),
      ),
    ).toBe('')
  },
)
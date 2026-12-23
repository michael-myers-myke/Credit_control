import {
  test,
  expect,
} from 'vitest'

import {
  createElement,
} from 'react'

import {
  renderToStaticMarkup,
} from 'react-dom/server'

import DashboardRendimientoRuta from '../../features/dashboard/components/DashboardRendimientoRuta'

// ==========================================
// PREPARACIÓN DE DATOS
// ==========================================

function ver(
  actual = {},
  variacion = {},
  props = {},
) {
  const ruta = {
    rutaId: 2,

    nombre: 'Sur',

    actual: {
      capitalPromedio: '5000000',

      rendimientoPorcentaje: '12.50',

      resultadoOperativo: '625000',

      ...actual,
    },

    variacion: {
      rendimientoPuntosPorcentuales: '2.50',

      ...variacion,
    },
  }

  return renderToStaticMarkup(
    createElement(
      DashboardRendimientoRuta,
      {
        admin: true,

        rutaId: '2',

        rendimiento: {
          rutas: [ruta],
        },

        ...props,
      },
    ),
  )
}

// ==========================================
// INDICADORES FINANCIEROS
// ==========================================

test('muestra la ruta y distingue porcentaje de puntos', () => {
  const html = ver()

  expect(html).toContain('Sur')

  expect(html).toContain('12,50 %')

  expect(html).toContain(
    'subió 2,50 puntos porcentuales',
  )
})

// ==========================================
// PERMISOS Y FILTROS
// ==========================================

test.each([
  {
    admin: false,
  },

  {
    rutaId: '',
  },

  {
    rutaId: 9,
  },
])(
  'oculta el panel con %j',
  (props) => {
    expect(
      ver({}, {}, props),
    ).toBe('')
  },
)

// ==========================================
// CAPITAL PROMEDIO INEXISTENTE
// ==========================================

test('sin capital no inventa una tasa', () => {
  const html = ver({
    capitalPromedio: '0',

    rendimientoPorcentaje: null,
  })

  expect(html).toContain(
    'Sin capital promedio',
  )

  expect(html).not.toContain(' %')

  expect(html).not.toContain(
    'puntos porcentuales',
  )
})

// ==========================================
// RENDIMIENTO IGUAL A CERO
// ==========================================

test('conserva un rendimiento real de cero', () => {
  const html = ver(
    {
      rendimientoPorcentaje: '0',

      resultadoOperativo: '0',
    },

    {
      rendimientoPuntosPorcentuales: null,
    },
  )

  expect(html).toContain('0,00 %')
})

// ==========================================
// PERIODOS DE DIFERENTE DURACIÓN
// ==========================================

test('omite la comparación de distinta duración', () => {
  const html = ver(
    {},
    {
      distintaDuracion: true,
    },
  )

  expect(html).not.toContain(
    'puntos porcentuales',
  )
})

// ==========================================
// RECUPERACIÓN DE PÉRDIDAS
// ==========================================

test('una pérdida puede mejorar', () => {
  const html = ver({
    resultadoOperativo: '-50000',

    rendimientoPorcentaje: '-1',
  })

  expect(html).toContain(
    'En pérdida',
  )

  expect(html).toContain(
    'subió 2,50',
  )
})
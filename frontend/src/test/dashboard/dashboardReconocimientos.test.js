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

import DashboardReconocimientos from '../../features/dashboard/components/DashboardReconocimientos'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

// ==========================================
// DATOS DE PRUEBA
// ==========================================

const rutas = [
  {
    rutaId: 1,
    nombre: 'Sur',
  },

  {
    rutaId: 2,
    nombre: 'Norte',
  },
]

const premio = {
  valor: '250000.00',
  rutaIds: [1],
}

// ==========================================
// RENDERIZACIÓN
// ==========================================

function mostrar(
  destacados,
  props = {},
) {
  const vista = document.createElement('div')

  vista.innerHTML = renderToStaticMarkup(
    createElement(
      DashboardReconocimientos,
      {
        admin: true,

        rendimiento: {
          rutas,
          destacados,
        },

        ...props,
      },
    ),
  )

  return vista
}

// ==========================================
// FORMATO MONETARIO
// ==========================================

test('presenta el crecimiento en pesos', () => {
  const vista = mostrar({
    mayorCrecimiento: premio,
  })

  expect(vista.textContent).toContain(
    formatMontoCaja(premio.valor),
  )

  expect(vista.textContent).toContain(
    'Sur',
  )

  expect(vista.textContent).not.toContain(
    '%',
  )
})

// ==========================================
// FORMATO PORCENTUAL
// ==========================================

test('presenta el rendimiento en porcentaje', () => {
  const vista = mostrar({
    mejorRendimiento: {
      valor: '12.50',

      rutaIds: ['2'],
    },
  })

  expect(vista.textContent).toContain(
    '12,50 %',
  )

  expect(vista.textContent).toContain(
    'Norte',
  )
})

// ==========================================
// EMPATES
// ==========================================

test('respeta empates sin duplicar rutas', () => {
  const vista = mostrar({
    mayorGanancia: {
      ...premio,

      rutaIds: [
        1,
        '1',
        2,
      ],
    },
  })

  expect(
    vista.querySelectorAll('li'),
  ).toHaveLength(2)

  expect(vista.textContent).toContain(
    '2 rutas empatadas',
  )
})

// ==========================================
// PERMISOS DEL COBRADOR
// ==========================================

test('oculta la sección al cobrador', () => {
  const vista = mostrar(
    {
      mayorGanancia: premio,
    },
    {
      admin: false,
    },
  )

  expect(vista.innerHTML).toBe('')
})

// ==========================================
// FILTRO DE RUTA INDIVIDUAL
// ==========================================

test('oculta la comparación para una ruta individual', () => {
  const vista = mostrar(
    {
      mayorGanancia: premio,
    },
    {
      rutaId: '1',
    },
  )

  expect(vista.innerHTML).toBe('')
})

// ==========================================
// RESULTADOS NO VÁLIDOS
// ==========================================

test('omite resultados ausentes o sin ganador válido', () => {
  const vista = mostrar({
    mayorGanancia: null,

    mejorRendimiento: {
      ...premio,

      valor: '0',
    },

    mayorCrecimiento: {
      ...premio,

      rutaIds: [99],
    },
  })

  expect(vista.innerHTML).toBe('')
})

// ==========================================
// RECONOCIMIENTOS ADICIONALES
// ==========================================

test('agrupa el cuarto y quinto reconocimiento', () => {
  const vista = mostrar({
    mayorGanancia: premio,

    mayorCrecimiento: premio,

    mejorRendimiento: {
      ...premio,

      valor: '10.00',
    },

    mayorReduccionGastos: premio,

    mejorRecuperacion: premio,
  })

  expect(
    vista.querySelectorAll('h3'),
  ).toHaveLength(5)

  expect(
    vista.querySelector('summary').textContent,
  ).toContain('(2)')
})


// ==========================================
// Presentación del rendimiento financiero
// ==========================================

test(
  'explica el rendimiento y solo aclara empates reales',
  () => {
    const vista = mostrar({
      mejorRendimiento: {
        valor: '2392.00',
        rutaIds: [1],
      },
    })

    expect(vista.textContent).toContain(
      '2.392,00 %',
    )

    expect(vista.textContent).toContain(
      'capital promedio',
    )

    expect(vista.textContent).not.toContain(
      'empate',
    )

    const empate = mostrar({
      mayorCrecimiento: {
        ...premio,
        rutaIds: [1, 2],
      },
    })

    expect(empate.textContent).toContain(
      'En caso de empate',
    )
  },
)
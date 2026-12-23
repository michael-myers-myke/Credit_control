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

import DashboardClasificacion from '../../features/dashboard/components/DashboardClasificacion'

// ==========================================
// PREPARACIÓN DE DATOS
// ==========================================

function mostrar(
  props = {},
  cambio = null,
) {
  const rutas = [
    100,
    100,
    -100,
    0,
  ].map((valor, indice) => ({
    rutaId: indice + 1,

    nombre: 'Ruta ' + (indice + 1),

    actual: {
      resultadoOperativo: String(valor),
    },

    variacion: indice === 0
      ? cambio
      : null,
  }))

  const clasificacion = [
    {
      rutaId: '2',
      puesto: 1,
    },

    {
      rutaId: 1,
      puesto: 1,
    },

    {
      rutaId: 3,
      puesto: 3,
    },
  ]

  const vista = document.createElement('div')

  vista.innerHTML = renderToStaticMarkup(
    createElement(
      DashboardClasificacion,
      {
        admin: true,

        rendimiento: {
          rutas,
          clasificacion,
        },

        ...props,
      },
    ),
  )

  return vista
}

// ==========================================
// ORDEN Y EMPATES
// ==========================================

test('respeta orden y puestos compartidos', () => {
  const filas = [
    ...mostrar().querySelectorAll('li'),
  ]

  expect(
    filas.map(
      (fila) =>
        fila.querySelector('h3').textContent,
    ),
  ).toEqual([
    'Ruta 2',
    'Ruta 1',
    'Ruta 3',
  ])

  expect(
    filas.map(
      (fila) =>
        fila.firstElementChild.textContent,
    ),
  ).toEqual([
    'Puesto 1',
    'Puesto 1',
    'Puesto 3',
  ])
})

// ==========================================
// REPRESENTACIÓN DE PÉRDIDAS
// ==========================================

test('las pérdidas quedan a la izquierda del cero', () => {
  const barras = mostrar().querySelectorAll(
    'div[aria-hidden] > div',
  )

  expect(barras[0].style.left).toBe('50%')

  expect(barras[2].style.left).toBe('0%')

  expect(barras[2].style.width).toBe('50%')
})

// ==========================================
// PERMISOS
// ==========================================

test('oculta la clasificación al cobrador', () => {
  const vista = mostrar({
    admin: false,
  })

  expect(vista.innerHTML).toBe('')
})

// ==========================================
// FILTRO INDIVIDUAL
// ==========================================

test('oculta la clasificación en una ruta individual', () => {
  const vista = mostrar({
    rutaId: '2',
  })

  expect(vista.innerHTML).toBe('')
})

// ==========================================
// VARIACIÓN PORCENTUAL
// ==========================================

test('muestra la variación comparable', () => {
  const resultadoOperativo = {
    diferencia: '20',

    porcentaje: '25',

    estado: 'comparable',
  }

  const indicadores = {
    resultadoOperativo,
  }

  const comparable = mostrar(
    {},
    {
      indicadores,
    },
  )

  expect(comparable.textContent).toContain(
    '+25,00 %',
  )

  const distintaDuracion = mostrar(
    {},
    {
      indicadores,

      distintaDuracion: true,
    },
  )

  expect(distintaDuracion.textContent)
    .not.toContain('Variación')
})

// ==========================================
// VARIACIÓN CON BASE CERO
// ==========================================

test('usa pesos cuando la base es cero', () => {
  const resultadoOperativo = {
    diferencia: '100',

    porcentaje: null,

    estado: 'base_cero',
  }

  const vista = mostrar(
    {},
    {
      indicadores: {
        resultadoOperativo,
      },
    },
  )

  expect(vista.textContent).toContain(
    'Variación +$',
  )

  expect(vista.textContent).not.toContain(
    '%',
  )
})

// ==========================================
// ESTADOS FINANCIEROS
// ==========================================

test('distingue pérdida y ganancia en descenso', () => {
  const resultadoOperativo = {
    diferencia: '-20',
  }

  const vista = mostrar(
    {},
    {
      indicadores: {
        resultadoOperativo,
      },
    },
  )

  expect(vista.textContent).toContain(
    'Ganancia en descenso',
  )

  expect(vista.textContent).toContain(
    'En pérdida',
  )
})

// ==========================================
// PERIODOS DE DIFERENTE DURACIÓN
// ==========================================

test('no señala descenso entre períodos de distinta duración', () => {
  const vista = mostrar(
    {},
    {
      distintaDuracion: true,

      indicadores: {
        resultadoOperativo: {
          diferencia: '-20',
        },
      },
    },
  )

  expect(vista.textContent).not.toContain(
    'Ganancia en descenso',
  )
})

// ==========================================
// EQUILIBRIO E INACTIVIDAD
// ==========================================

test('separa equilibrio e inactividad sin duplicar rutas', () => {
  const vista = mostrar({
    rendimiento: {
      rutas: [
        {
          rutaId: 1,

          nombre: 'Sur',

          actual: {
            resultadoOperativo: '0',
          },
        },

        {
          rutaId: 2,

          nombre: 'Norte',
        },
      ],

      clasificacion: [
        {
          rutaId: 1,

          puesto: 1,
        },
      ],

      sinActividad: [
        2,
        '2',
        99,
      ],
    },
  })

  expect(vista.textContent).toContain(
    'En equilibrio',
  )

  expect(
    vista.querySelector('summary').textContent,
  ).toContain(
    '1 ruta sin actividad',
  )

  expect(
    vista.querySelector('details ul').textContent,
  ).toBe('Norte')
})

// ==========================================
// TODAS LAS RUTAS SIN ACTIVIDAD
// ==========================================

test('mantiene el desplegable sin rutas activas', () => {
  const vista = mostrar({
    rendimiento: {
      rutas: [
        {
          rutaId: 1,

          nombre: 'Sur',
        },

        {
          rutaId: 2,

          nombre: 'Norte',
        },
      ],

      clasificacion: [],

      sinActividad: [
        1,
        2,
      ],
    },
  })

  expect(
    vista.querySelectorAll('details li'),
  ).toHaveLength(2)

  expect(
    vista.querySelector('ol li'),
  ).toBeNull()
})
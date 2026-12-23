import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'

import {
  act,
  createElement,
} from 'react'

import { createRoot } from 'react-dom/client'

import {
  COLORES_EVOLUCION,
  obtenerExtremosEvolucion,
  obtenerEscalaEvolucion,
  calcularPuntoEquilibrio,
  obtenerColorResultado,
  obtenerEstiloGrafica,
} from '../../features/dashboard/utils/dashboardExtremos'

import DashboardEvolucion from '../../features/dashboard/components/DashboardEvolucion'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

vi.mock('recharts', async (importOriginal) => {
  const original = await importOriginal()

  const {
    createElement,
    cloneElement,
  } = await import('react')

  return {
    ...original,

    ResponsiveContainer: ({ children }) =>
      createElement(
        'div',
        {
          'data-testid': 'grafica-extremos',
        },
        cloneElement(children, {
          width: 800,
          height: 320,
        }),
      ),
  }
})

function crearDatos() {
  return [
    {
      dia: 1,
      fechaActual: '2026-12-01',
      actual: 0,
      anterior: 0,
    },
    {
      dia: 2,
      fechaActual: '2026-12-02',
      actual: 32000,
      anterior: 0,
    },
    {
      dia: 3,
      fechaActual: '2026-12-03',
      actual: 52000,
      anterior: 0,
    },
    {
      dia: 4,
      fechaActual: '2026-12-04',
      actual: -70000,
      anterior: 0,
    },
    {
      dia: 5,
      fechaActual: '2026-12-05',
      actual: -15000,
      anterior: 0,
    },
  ]
}

describe('Extremos financieros', () => {
  test('identifica el mayor resultado diario', () => {
    const extremos = obtenerExtremosEvolucion(
      crearDatos(),
    )

    expect(extremos.mayor.actual).toBe(52000)

    expect(extremos.mayor.fechaActual).toBe(
      '2026-12-03',
    )
  })

  test('identifica el menor resultado diario', () => {
    const extremos = obtenerExtremosEvolucion(
      crearDatos(),
    )

    expect(extremos.menor.actual).toBe(-70000)

    expect(extremos.menor.fechaActual).toBe(
      '2026-12-04',
    )
  })

  test('cuenta solamente registros válidos', () => {
    const datos = [
      ...crearDatos(),
      {
        actual: null,
        fechaActual: null,
      },
    ]

    const extremos = obtenerExtremosEvolucion(datos)

    expect(extremos.cantidad).toBe(5)
  })

  test('ignora valores del periodo anterior', () => {
    const extremos = obtenerExtremosEvolucion([
      {
        fechaActual: '2026-01-01',
        actual: 100,
        anterior: 999999,
      },
    ])

    expect(extremos.mayor.actual).toBe(100)
    expect(extremos.menor.actual).toBe(100)
  })

  test('detecta valores constantes', () => {
    const extremos = obtenerExtremosEvolucion([
      {
        fechaActual: '2026-01-01',
        actual: 50000,
      },
      {
        fechaActual: '2026-01-02',
        actual: 50000,
      },
    ])

    expect(extremos.iguales).toBe(true)
  })

  test('conserva el primer registro en caso de empate', () => {
    const extremos = obtenerExtremosEvolucion([
      {
        fechaActual: '2026-01-01',
        actual: 50000,
      },
      {
        fechaActual: '2026-01-02',
        actual: 50000,
      },
    ])

    expect(extremos.mayor.fechaActual).toBe(
      '2026-01-01',
    )
  })

  test('maneja arreglos vacíos', () => {
    const extremos = obtenerExtremosEvolucion([])

    expect(extremos.mayor).toBeNull()
    expect(extremos.menor).toBeNull()
    expect(extremos.cantidad).toBe(0)
  })

  test('maneja respuestas inexistentes', () => {
    const extremos = obtenerExtremosEvolucion(null)

    expect(extremos.cantidad).toBe(0)
    expect(extremos.iguales).toBe(false)
  })
})

describe('Escala financiera', () => {
  test('incluye resultados positivos y negativos', () => {
    const escala = obtenerEscalaEvolucion(
      crearDatos(),
    )

    expect(escala.minimo).toBe(-70000)
    expect(escala.maximo).toBe(52000)
    expect(escala.tieneNegativos).toBe(true)
    expect(escala.tienePositivos).toBe(true)
  })

  test('considera también el periodo anterior', () => {
    const escala = obtenerEscalaEvolucion([
      {
        actual: 10000,
        anterior: 80000,
      },
    ])

    expect(escala.maximo).toBe(80000)
  })

  test('mantiene una escala válida cuando todo es cero', () => {
    const escala = obtenerEscalaEvolucion([
      {
        actual: 0,
        anterior: 0,
      },
    ])

    expect(escala.minimo).toBe(0)
    expect(escala.maximo).toBeGreaterThan(0)
  })

  test('incluye el cero cuando todos los valores son negativos', () => {
    const escala = obtenerEscalaEvolucion([
      {
        actual: -90000,
        anterior: -10000,
      },
    ])

    expect(escala.minimo).toBe(-90000)
    expect(escala.maximo).toBe(0)
  })
})

describe('Punto de equilibrio', () => {
  test('calcula el cruce de valores positivos y negativos', () => {
    const punto = calcularPuntoEquilibrio(
      crearDatos(),
    )

    expect(punto).toBeCloseTo(
      52000 / 122000,
      5,
    )
  })

  test('ubica el equilibrio en el centro para valores simétricos', () => {
    const punto = calcularPuntoEquilibrio([
      { actual: 100000 },
      { actual: -100000 },
    ])

    expect(punto).toBe(0.5)
  })

  test('maneja resultados exclusivamente positivos', () => {
    const punto = calcularPuntoEquilibrio([
      { actual: 100000 },
      { actual: 50000 },
    ])

    expect(punto).toBe(1)
  })

  test('maneja resultados exclusivamente negativos', () => {
    const punto = calcularPuntoEquilibrio([
      { actual: -100000 },
      { actual: -50000 },
    ])

    expect(punto).toBe(0)
  })

  test('ignora los extremos del periodo anterior para el degradado', () => {
    const punto = calcularPuntoEquilibrio([
      {
        actual: 100,
        anterior: 50000,
      },
      {
        actual: -100,
        anterior: -100000,
      },
    ])

    expect(punto).toBe(0.5)
  })

  test('maneja valores inexistentes sin generar NaN', () => {
    expect(
      calcularPuntoEquilibrio([]),
    ).toBe(1)

    expect(
      calcularPuntoEquilibrio(null),
    ).toBe(1)
  })
})

describe('Colores de evolución financiera', () => {
  test('asigna verde a los resultados positivos', () => {
    expect(
      obtenerColorResultado(50000),
    ).toBe(COLORES_EVOLUCION.positivo)
  })

  test('asigna rojo a los resultados negativos', () => {
    expect(
      obtenerColorResultado(-50000),
    ).toBe(COLORES_EVOLUCION.negativo)
  })

  test('asigna gris al punto de equilibrio', () => {
    expect(
      obtenerColorResultado(0),
    ).toBe(COLORES_EVOLUCION.neutral)
  })

  test('activa la gráfica bicolor para resultados mixtos', () => {
    const estilo = obtenerEstiloGrafica(
      crearDatos(),
      'resultadoOperativo',
      '#16a34a',
    )

    expect(estilo.bicolor).toBe(true)
  })

  test('utiliza rojo cuando todos los resultados son negativos', () => {
    const estilo = obtenerEstiloGrafica(
      [
        { actual: -10000 },
        { actual: -5000 },
      ],
      'resultadoOperativo',
      '#16a34a',
    )

    expect(estilo.bicolor).toBe(false)

    expect(estilo.color).toBe(
      COLORES_EVOLUCION.negativo,
    )
  })

  test('conserva el color original de los demás indicadores', () => {
    const estilo = obtenerEstiloGrafica(
      crearDatos(),
      'recaudado',
      '#4f46e5',
    )

    expect(estilo.bicolor).toBe(false)
    expect(estilo.color).toBe('#4f46e5')
  })

  test('utiliza color neutral para resultados en cero', () => {
    const estilo = obtenerEstiloGrafica(
      [
        { actual: 0 },
        { actual: 0 },
      ],
      'resultadoOperativo',
      '#16a34a',
    )

    expect(estilo.color).toBe(
      COLORES_EVOLUCION.neutral,
    )
  })
})

describe('Integración visual de extremos', () => {
  let contenedor
  let root

  const entornoAnterior =
    globalThis.IS_REACT_ACT_ENVIRONMENT

  async function renderizar(valores) {
    const evolucion = {
      actual: valores.map((valor, indice) => ({
        fecha: `2026-01-${String(
          indice + 1,
        ).padStart(2, '0')}`,
        resultadoOperativo: String(valor),
        recaudado: '0',
        gastos: '0',
      })),

      anterior: null,
    }

    await act(async () => {
      root.render(
        createElement(DashboardEvolucion, {
          admin: true,
          evolucion,
        }),
      )
    })
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true

    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    )

    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}

        unobserve() {}

        disconnect() {}
      },
    )

    contenedor = document.createElement('div')

    document.body.appendChild(contenedor)

    root = createRoot(contenedor)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })

    contenedor.remove()

    vi.unstubAllGlobals()
    vi.restoreAllMocks()

    globalThis.IS_REACT_ACT_ENVIRONMENT =
      entornoAnterior
  })

  test('muestra los dos resultados destacados', async () => {
    await renderizar([
      32000,
      52000,
      -70000,
      -15000,
    ])

    expect(contenedor.textContent).toContain(
      'Mayor resultado diario',
    )

    expect(contenedor.textContent).toContain(
      'Menor resultado diario',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(52000),
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(-70000),
    )
  })

  test('muestra las leyendas positiva y negativa', async () => {
    await renderizar([50000, -20000])

    expect(contenedor.textContent).toContain(
      'Resultado positivo',
    )

    expect(contenedor.textContent).toContain(
      'Resultado negativo',
    )
  })

  test('muestra una única tarjeta para resultados constantes', async () => {
    await renderizar([50000, 50000, 50000])

    expect(contenedor.textContent).toContain(
      'Valor diario constante',
    )

    expect(contenedor.textContent).not.toContain(
      'Menor resultado diario',
    )
  })

  test('muestra una única tarjeta al consultar un solo día', async () => {
    await renderizar([35000])

    expect(contenedor.textContent).toContain(
      'Resultado del día',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(35000),
    )
  })

  test('muestra resultados negativos sin reconocimientos positivos', async () => {
    await renderizar([-10000, -50000])

    expect(contenedor.textContent).toContain(
      formatMontoCaja(-10000),
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(-50000),
    )

    expect(
      contenedor.querySelector('.text-emerald-700'),
    ).toBeNull()
  })

  test('conserva el estado vacío sin registros', async () => {
    await renderizar([])

    expect(contenedor.textContent).toContain(
      'Sin información para graficar',
    )
  })
})
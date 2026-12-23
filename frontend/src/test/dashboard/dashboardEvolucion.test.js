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

import DashboardEvolucion from '../../features/dashboard/components/DashboardEvolucion'

import DashboardEvolucionTooltip from '../../features/dashboard/components/DashboardEvolucionTooltip'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

vi.mock('recharts', async (importOriginal) => {
  const original = await importOriginal()

  const { createElement, cloneElement } = await import('react')

  return {
    ...original,

    ResponsiveContainer: ({ children }) =>
      createElement(
        'div',
        {
          'data-testid': 'grafica-evolucion',
        },
        cloneElement(children, {
          width: 800,
          height: 320,
        }),
      ),
  }
})

let contenedor
let root

const entornoActAnterior =
  globalThis.IS_REACT_ACT_ENVIRONMENT

function crearEvolucion() {
  return {
    actual: [
      {
        fecha: '2026-01-01',
        recaudado: '150000.00',
        capitalRecuperado: '100000.00',
        interesesRecaudados: '50000.00',
        gastos: '10000.00',
        resultadoOperativo: '40000.00',
      },
      {
        fecha: '2026-01-02',
        recaudado: '350000.00',
        capitalRecuperado: '200000.00',
        interesesRecaudados: '150000.00',
        gastos: '30000.00',
        resultadoOperativo: '120000.00',
      },
    ],

    anterior: [
      {
        fecha: '2025-12-01',
        recaudado: '100000.00',
        capitalRecuperado: '80000.00',
        interesesRecaudados: '20000.00',
        gastos: '5000.00',
        resultadoOperativo: '15000.00',
      },
      {
        fecha: '2025-12-02',
        recaudado: '250000.00',
        capitalRecuperado: '150000.00',
        interesesRecaudados: '100000.00',
        gastos: '20000.00',
        resultadoOperativo: '80000.00',
      },
    ],
  }
}

async function renderizar(
  propiedades = {},
) {
  await act(async () => {
    root.render(
      createElement(DashboardEvolucion, {
        evolucion: crearEvolucion(),
        admin: true,
        ...propiedades,
      }),
    )
  })
}

async function renderizarTooltip(
  propiedades = {},
) {
  await act(async () => {
    root.render(
      createElement(DashboardEvolucionTooltip, {
        active: true,
        indicador: 'resultadoOperativo',
        nombre: 'Resultado operativo',
        color: '#16a34a',

        payload: [
          {
            payload: {
              dia: 1,
              fechaActual: '2026-01-01',
              fechaAnterior: '2025-12-01',
              actual: 150000,
              anterior: 100000,
            },
          },
        ],

        ...propiedades,
      }),
    )
  })
}

async function seleccionarIndicador(valor) {
  const selector = contenedor.querySelector('select')

  await act(async () => {
    selector.value = valor

    selector.dispatchEvent(
      new Event('change', {
        bubbles: true,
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
    entornoActAnterior
})

describe('DashboardEvolucion', () => {
  test('renderiza el título de evolución financiera', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Evolución financiera',
    )
  })

  test('renderiza el contenedor de la gráfica', async () => {
    await renderizar()

    const grafica = contenedor.querySelector(
      '[data-testid="grafica-evolucion"]',
    )

    expect(grafica).not.toBeNull()
  })

  test('ofrece cinco indicadores al administrador', async () => {
    await renderizar()

    const opciones = contenedor.querySelectorAll(
      'select option',
    )

    expect(opciones).toHaveLength(5)
  })

  test('selecciona inicialmente el resultado operativo', async () => {
    await renderizar()

    const selector = contenedor.querySelector('select')

    expect(selector.value).toBe('resultadoOperativo')
  })

  test('limita los indicadores disponibles para cobradores', async () => {
    await renderizar({
      admin: false,
    })

    const opciones = Array.from(
      contenedor.querySelectorAll('select option'),
    )

    expect(
      opciones.map((opcion) => opcion.value),
    ).toEqual([
      'recaudado',
      'gastos',
    ])
  })

  test('selecciona el recaudo para el cobrador', async () => {
    await renderizar({
      admin: false,
    })

    const selector = contenedor.querySelector('select')

    expect(selector.value).toBe('recaudado')
  })

  test('permite cambiar el indicador financiero', async () => {
    await renderizar()

    await seleccionarIndicador('recaudado')

    const selector = contenedor.querySelector('select')

    expect(selector.value).toBe('recaudado')

    expect(contenedor.textContent).toContain(
      'Día de mayor recaudo',
    )
  })

  test('muestra el mayor resultado operativo diario', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Mayor resultado diario',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(120000),
    )
  })

  test('identifica el día con menores gastos', async () => {
    await renderizar()

    await seleccionarIndicador('gastos')

    expect(contenedor.textContent).toContain(
      'Día de menores gastos',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(10000),
    )
  })

  test('muestra la leyenda del periodo anterior', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Periodo anterior',
    )
  })

  test('oculta la comparación cuando no está disponible', async () => {
    const evolucion = crearEvolucion()

    evolucion.anterior = null

    await renderizar({
      evolucion,
    })

    expect(contenedor.textContent).not.toContain(
      'Periodo anterior',
    )
  })

  test('informa cuando los periodos tienen distinta duración', async () => {
    const evolucion = crearEvolucion()

    evolucion.anterior = evolucion.anterior.slice(0, 1)

    await renderizar({
      evolucion,
    })

    expect(contenedor.textContent).toContain(
      'Los periodos tienen diferente duración',
    )
  })

  test('muestra el estado vacío sin registros', async () => {
    await renderizar({
      evolucion: {
        actual: [],
        anterior: [],
      },
    })

    expect(contenedor.textContent).toContain(
      'Sin información para graficar',
    )

    expect(
      contenedor.querySelector(
        '[data-testid="grafica-evolucion"]',
      ),
    ).toBeNull()
  })

  test('permite representar resultados negativos', async () => {
    const evolucion = {
      actual: [
        {
          fecha: '2026-01-01',
          resultadoOperativo: '-50000.00',
        },
        {
          fecha: '2026-01-02',
          resultadoOperativo: '-15000.00',
        },
      ],
      anterior: null,
    }

    await renderizar({
      evolucion,
    })

    expect(contenedor.textContent).toContain(
      formatMontoCaja(-15000),
    )
  })

  test('restringe el indicador al cambiar de administrador a cobrador', async () => {
    await renderizar({
      admin: true,
    })

    await renderizar({
      admin: false,
    })

    const selector = contenedor.querySelector('select')

    expect(selector.value).toBe('recaudado')

    expect(contenedor.textContent).not.toContain(
      'Resultado operativo',
    )
  })
})

describe('DashboardEvolucionTooltip', () => {
  test('muestra los valores de los dos periodos', async () => {
    await renderizarTooltip()

    expect(contenedor.textContent).toContain(
      formatMontoCaja(150000),
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(100000),
    )
  })

  test('muestra la diferencia diaria', async () => {
    await renderizarTooltip()

    expect(contenedor.textContent).toContain(
      'Diferencia',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(50000),
    )
  })

  test('oculta el tooltip cuando está inactivo', async () => {
    await renderizarTooltip({
      active: false,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('oculta el tooltip cuando no hay información', async () => {
    await renderizarTooltip({
      payload: [],
    })

    expect(contenedor.textContent).toBe('')
  })

  test('omite la diferencia si no existe periodo anterior', async () => {
    await renderizarTooltip({
      payload: [
        {
          payload: {
            dia: 1,
            fechaActual: '2026-01-01',
            fechaAnterior: null,
            actual: 150000,
            anterior: null,
          },
        },
      ],
    })

    expect(contenedor.textContent).not.toContain(
      'Diferencia',
    )

    expect(contenedor.textContent).not.toContain(
      'Periodo anterior',
    )
  })

  test('considera favorable una reducción de gastos', async () => {
    await renderizarTooltip({
      indicador: 'gastos',
      nombre: 'Gastos',

      payload: [
        {
          payload: {
            dia: 1,
            fechaActual: '2026-01-01',
            fechaAnterior: '2025-12-01',
            actual: 30000,
            anterior: 50000,
          },
        },
      ],
    })

    expect(
      contenedor.querySelector('.text-emerald-700'),
    ).not.toBeNull()
  })
})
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

import DashboardDona from '../../features/dashboard/components/DashboardDona'

let contenedor
let root

let frames
let siguienteId
let movimientoReducido

const entornoAnterior =
  globalThis.IS_REACT_ACT_ENVIRONMENT

// ==========================================
// DATOS DE PRUEBA
// ==========================================

function crearSegmentos() {
  return [
    {
      clave: 'capitalRecuperado',
      nombre: 'Capital recuperado',
      valor: 750000,
      porcentaje: 75,
      color: '#4f46e5',
    },
    {
      clave: 'interesesRecaudados',
      nombre: 'Intereses recaudados',
      valor: 250000,
      porcentaje: 25,
      color: '#16a34a',
    },
  ]
}

// ==========================================
// RENDERIZACIÓN
// ==========================================

async function renderizar(propiedades = {}) {
  await act(async () => {
    root.render(
      createElement(DashboardDona, {
        titulo: 'Distribución del recaudo',

        segmentos: crearSegmentos(),

        porcentajeCentral: 25,

        etiquetaCentral: 'Intereses',

        ...propiedades,
      }),
    )
  })
}

// ==========================================
// CONTROL DE ANIMACIÓN
// ==========================================

async function avanzarFrame(tiempo) {
  const pendientes = Array.from(
    frames.values(),
  )

  frames.clear()

  await act(async () => {
    for (const callback of pendientes) {
      callback(tiempo)
    }
  })
}

function obtenerPorcentaje() {
  return contenedor.querySelector(
    '[data-testid="porcentaje-central"]',
  )?.textContent
}

// ==========================================
// CONFIGURACIÓN
// ==========================================

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  frames = new Map()

  siguienteId = 0

  movimientoReducido = false

  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback) => {
      siguienteId += 1

      frames.set(siguienteId, callback)

      return siguienteId
    }),
  )

  vi.stubGlobal(
    'cancelAnimationFrame',
    vi.fn((id) => {
      frames.delete(id)
    }),
  )

  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query) => ({
      matches: movimientoReducido,

      media: query,

      onchange: null,

      addListener: vi.fn(),

      removeListener: vi.fn(),

      addEventListener: vi.fn(),

      removeEventListener: vi.fn(),

      dispatchEvent: vi.fn(),
    })),
  )

  contenedor = document.createElement('div')

  document.body.appendChild(contenedor)

  root = createRoot(contenedor)
})

afterEach(async () => {
  if (root) {
    await act(async () => {
      root.unmount()
    })
  }

  contenedor.remove()

  vi.unstubAllGlobals()

  vi.restoreAllMocks()

  globalThis.IS_REACT_ACT_ENVIRONMENT =
    entornoAnterior
})

// ==========================================
// ANIMACIONES
// ==========================================

describe('Animaciones del Dashboard', () => {
  test('inicia el porcentaje central en cero', async () => {
    await renderizar()

    expect(obtenerPorcentaje()).toBe('0 %')
  })

  test('actualiza progresivamente el porcentaje', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(450)

    expect(obtenerPorcentaje()).toBe(
      '21,88 %',
    )
  })

  test('finaliza con el porcentaje correcto', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(900)

    expect(obtenerPorcentaje()).toBe('25 %')
  })

  test('respeta el retraso configurado', async () => {
    await renderizar({
      retraso: 240,
    })

    await avanzarFrame(0)

    await avanzarFrame(200)

    expect(obtenerPorcentaje()).toBe('0 %')

    await avanzarFrame(1140)

    expect(obtenerPorcentaje()).toBe('25 %')
  })

  test('evita animaciones con movimiento reducido', async () => {
    movimientoReducido = true

    await renderizar()

    expect(obtenerPorcentaje()).toBe('25 %')
  })

  test('cancela los frames al desmontar el componente', async () => {
    await renderizar()

    expect(frames.size).toBeGreaterThan(0)

    await act(async () => {
      root.unmount()
    })

    root = null

    expect(frames.size).toBe(0)

    expect(
      window.cancelAnimationFrame,
    ).toHaveBeenCalled()
  })

  test('finaliza sin dejar frames pendientes', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(1000)

    expect(frames.size).toBe(0)
  })

  test('maneja porcentajes con decimales', async () => {
    await renderizar({
      porcentajeCentral: 99.05,
    })

    await avanzarFrame(0)

    await avanzarFrame(900)

    expect(obtenerPorcentaje()).toBe(
      '99,05 %',
    )
  })

  test('mantiene visibles los montos durante la animación', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      '750.000',
    )

    expect(contenedor.textContent).toContain(
      '250.000',
    )
  })
})

// ==========================================
// INTERACTIVIDAD
// ==========================================

describe('Interactividad de la dona', () => {
  test('renderiza los segmentos SVG', async () => {
    await renderizar()

    const segmentos = contenedor.querySelectorAll(
      '[data-segmento]',
    )

    expect(segmentos).toHaveLength(2)
  })

  test('dibuja progresivamente los segmentos', async () => {
    await renderizar()

    const segmento = contenedor.querySelector(
      '[data-segmento="0"]',
    )

    expect(
      segmento.getAttribute('opacity'),
    ).toBe('0')

    await avanzarFrame(0)

    await avanzarFrame(900)

    expect(
      segmento.getAttribute('opacity'),
    ).toBe('1')
  })

  test('selecciona un segmento desde la leyenda', async () => {
    await renderizar()

    const boton = contenedor.querySelector(
      'button',
    )

    await act(async () => {
      boton.click()
    })

    expect(
      boton.getAttribute('aria-pressed'),
    ).toBe('true')

    expect(obtenerPorcentaje()).toBe('75 %')
  })

  test('permite deseleccionar un segmento', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(900)

    const boton = contenedor.querySelector(
      'button',
    )

    await act(async () => {
      boton.click()
    })

    await act(async () => {
      boton.click()
    })

    expect(
      boton.getAttribute('aria-pressed'),
    ).toBe('false')

    expect(obtenerPorcentaje()).toBe('25 %')
  })

  test('permite cancelar la selección con Escape', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(900)

    const boton = contenedor.querySelector(
      'button',
    )

    await act(async () => {
      boton.click()
    })

    await act(async () => {
      boton.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',

          bubbles: true,
        }),
      )
    })

    expect(
      boton.getAttribute('aria-pressed'),
    ).toBe('false')

    expect(obtenerPorcentaje()).toBe('25 %')
  })

  test('destaca el segmento seleccionado', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(900)

    const boton = contenedor.querySelector(
      'button',
    )

    await act(async () => {
      boton.click()
    })

    const segmento = contenedor.querySelector(
      '[data-segmento="0"]',
    )

    expect(
      segmento.getAttribute('stroke-width'),
    ).toBe('32')
  })

  test('atenúa los demás segmentos', async () => {
    await renderizar()

    await avanzarFrame(0)

    await avanzarFrame(900)

    const boton = contenedor.querySelector(
      'button',
    )

    await act(async () => {
      boton.click()
    })

    const segmento = contenedor.querySelector(
      '[data-segmento="1"]',
    )

    expect(
      segmento.getAttribute('opacity'),
    ).toBe('0.3')
  })
})

// ==========================================
// ESTADOS ESPECIALES
// ==========================================

describe('Estados especiales de la gráfica', () => {
  test('muestra el estado vacío sin segmentos', async () => {
    await renderizar({
      segmentos: [],
    })

    expect(contenedor.textContent).toContain(
      'Sin datos',
    )
  })

  test('ignora segmentos con valores negativos', async () => {
    await renderizar({
      segmentos: [
        {
          nombre: 'Valor inválido',
          valor: -1000,
          porcentaje: 100,
          color: '#dc2626',
        },
      ],
    })

    expect(contenedor.textContent).toContain(
      'Sin datos',
    )
  })

  test('maneja una dona con un único segmento', async () => {
    await renderizar({
      segmentos: [
        {
          clave: 'gastosCubiertos',
          nombre: 'Gastos cubiertos',
          valor: 100000,
          porcentaje: 100,
          color: '#16a34a',
        },
      ],

      porcentajeCentral: 100,
    })

    await avanzarFrame(0)

    await avanzarFrame(900)

    expect(obtenerPorcentaje()).toBe('100 %')

    expect(
      contenedor.querySelectorAll(
        '[data-segmento]',
      ),
    ).toHaveLength(1)
  })

  test('no inicia animaciones para datos vacíos', async () => {
    await renderizar({
      segmentos: [],
    })

    expect(frames.size).toBe(0)
  })

  test('mantiene la identificación accesible de la gráfica', async () => {
    await renderizar()

    const grupo = contenedor.querySelector(
      '[role="group"]',
    )

    expect(
      grupo.getAttribute('aria-label'),
    ).toBe('Distribución del recaudo')

    expect(
      contenedor.querySelector(
        'svg[role="img"]',
      ),
    ).not.toBeNull()
  })
})
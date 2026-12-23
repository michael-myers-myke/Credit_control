import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
} from 'vitest'

import {
  act,
  createElement,
} from 'react'

import { createRoot } from 'react-dom/client'

import {
  formatearPorcentajeDistribucion,
  obtenerDistribucionRecaudo,
  obtenerDistribucionIntereses,
  obtenerDistribucionRutas,
} from '../../features/dashboard/utils/dashboardDistribucion'

import DashboardDistribucion from '../../features/dashboard/components/DashboardDistribucion'

import DashboardDona from '../../features/dashboard/components/DashboardDona'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

let contenedor
let root

const entornoActAnterior =
  globalThis.IS_REACT_ACT_ENVIRONMENT

function crearDistribucion() {
  return {
    recaudo: {
      total: '1000000.00',

      segmentos: [
        {
          clave: 'capitalRecuperado',
          monto: '750000.00',
          porcentaje: '75.00',
        },
        {
          clave: 'interesesRecaudados',
          monto: '250000.00',
          porcentaje: '25.00',
        },
      ],
    },

    intereses: {
      total: '250000.00',
      gastosTotales: '50000.00',
      gastosSinCubrir: '0.00',

      segmentos: [
        {
          clave: 'gastosCubiertos',
          monto: '50000.00',
          porcentaje: '20.00',
        },
        {
          clave: 'resultadoPositivo',
          monto: '200000.00',
          porcentaje: '80.00',
        },
      ],
    },

    rutasPositivas: {
      total: '200000.00',

      segmentos: [
        {
          rutaId: 1,
          nombre: 'Cobro Sociedad',
          monto: '120000.00',
          porcentaje: '60.00',
        },
        {
          rutaId: 2,
          nombre: 'Ruta Centro',
          monto: '80000.00',
          porcentaje: '40.00',
        },
      ],
    },

    perdidasRutas: '0.00',
    resultadoOperativo: '200000.00',
  }
}

async function renderizar(propiedades = {}) {
  await act(async () => {
    root.render(
      createElement(DashboardDistribucion, {
        admin: true,
        distribucion: crearDistribucion(),
        ...propiedades,
      }),
    )
  })
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  contenedor = document.createElement('div')

  document.body.appendChild(contenedor)

  root = createRoot(contenedor)
})

afterEach(async () => {
  await act(async () => {
    root.unmount()
  })

  contenedor.remove()

  globalThis.IS_REACT_ACT_ENVIRONMENT =
    entornoActAnterior
})

describe('Formato de porcentajes', () => {
  test('formatea porcentajes enteros', () => {
    expect(
      formatearPorcentajeDistribucion(25),
    ).toBe('25 %')
  })

  test('formatea porcentajes decimales', () => {
    expect(
      formatearPorcentajeDistribucion('82.50'),
    ).toBe('82,5 %')
  })

  test('maneja porcentajes inexistentes', () => {
    expect(
      formatearPorcentajeDistribucion(null),
    ).toBe('—')
  })

  test('conserva el porcentaje cero', () => {
    expect(
      formatearPorcentajeDistribucion(0),
    ).toBe('0 %')
  })
})

describe('Distribución del recaudo', () => {
  test('identifica el porcentaje de intereses', () => {
    const datos = obtenerDistribucionRecaudo(
      crearDistribucion().recaudo,
    )

    expect(datos.porcentajeCentral).toBe(25)
    expect(datos.total).toBe(1000000)
    expect(datos.segmentos).toHaveLength(2)
  })

  test('genera un mensaje positivo cuando hay intereses', () => {
    const datos = obtenerDistribucionRecaudo(
      crearDistribucion().recaudo,
    )

    expect(datos.mensaje.tipo).toBe('positivo')
    expect(datos.mensaje.texto).toContain('25 %')
  })

  test('identifica recaudos exclusivos de capital', () => {
    const datos = obtenerDistribucionRecaudo({
      total: '500000.00',

      segmentos: [
        {
          clave: 'capitalRecuperado',
          monto: '500000.00',
          porcentaje: '100.00',
        },
      ],
    })

    expect(datos.porcentajeCentral).toBe(0)

    expect(datos.mensaje.tipo).toBe('informativo')

    expect(datos.mensaje.texto).toContain(
      'recuperación de capital',
    )
  })

  test('maneja periodos sin recaudos', () => {
    const datos = obtenerDistribucionRecaudo({
      total: '0.00',
      segmentos: [],
    })

    expect(datos.segmentos).toEqual([])
    expect(datos.mensaje.tipo).toBe('neutral')
    expect(datos.porcentajeCentral).toBeNull()
  })
})

describe('Distribución de intereses', () => {
  test('identifica el porcentaje conservado', () => {
    const datos = obtenerDistribucionIntereses(
      crearDistribucion().intereses,
    )

    expect(datos.porcentajeCentral).toBe(80)
    expect(datos.gastosTotales).toBe(50000)
  })

  test('destaca los resultados positivos', () => {
    const datos = obtenerDistribucionIntereses(
      crearDistribucion().intereses,
    )

    expect(datos.mensaje.tipo).toBe('positivo')
    expect(datos.mensaje.texto).toContain('80 %')
  })

  test('advierte cuando los gastos superan los intereses', () => {
    const datos = obtenerDistribucionIntereses({
      total: '100000.00',
      gastosTotales: '150000.00',
      gastosSinCubrir: '50000.00',

      segmentos: [
        {
          clave: 'gastosCubiertos',
          monto: '100000.00',
          porcentaje: '100.00',
        },
      ],
    })

    expect(datos.mensaje.tipo).toBe('advertencia')

    expect(datos.mensaje.texto).toContain(
      formatMontoCaja(50000),
    )

    expect(datos.porcentajeCentral).toBe(0)
  })

  test('identifica el punto de equilibrio', () => {
    const datos = obtenerDistribucionIntereses({
      total: '100000.00',
      gastosTotales: '100000.00',
      gastosSinCubrir: '0.00',

      segmentos: [
        {
          clave: 'gastosCubiertos',
          monto: '100000.00',
          porcentaje: '100.00',
        },
      ],
    })

    expect(datos.mensaje.tipo).toBe('informativo')

    expect(datos.mensaje.texto).toContain(
      'exactamente',
    )
  })

  test('maneja gastos sin intereses recaudados', () => {
    const datos = obtenerDistribucionIntereses({
      total: '0.00',
      gastosTotales: '75000.00',
      gastosSinCubrir: '75000.00',
      segmentos: [],
    })

    expect(datos.mensaje.tipo).toBe('advertencia')

    expect(datos.mensaje.texto).toContain(
      formatMontoCaja(75000),
    )
  })
})

describe('Distribución por rutas', () => {
  test('identifica la ruta con mayor contribución', () => {
    const datos = obtenerDistribucionRutas(
      crearDistribucion(),
    )

    expect(datos.segmentos[0].nombre).toBe(
      'Cobro Sociedad',
    )

    expect(datos.porcentajeCentral).toBe(60)
  })

  test('genera un reconocimiento para la ruta principal', () => {
    const datos = obtenerDistribucionRutas(
      crearDistribucion(),
    )

    expect(datos.mensaje.tipo).toBe('destacado')

    expect(datos.mensaje.texto).toContain(
      'Cobro Sociedad',
    )
  })

  test('reconoce los empates entre rutas', () => {
    const distribucion = crearDistribucion()

    distribucion.rutasPositivas.segmentos = [
      {
        rutaId: 1,
        nombre: 'Ruta A',
        monto: '100000.00',
        porcentaje: '50.00',
      },
      {
        rutaId: 2,
        nombre: 'Ruta B',
        monto: '100000.00',
        porcentaje: '50.00',
      },
    ]

    const datos = obtenerDistribucionRutas(
      distribucion,
    )

    expect(datos.mensaje.tipo).toBe('informativo')

    expect(datos.mensaje.texto).toContain(
      '2 rutas comparten',
    )
  })

  test('conserva la información de pérdidas', () => {
    const distribucion = crearDistribucion()

    distribucion.perdidasRutas = '50000.00'
    distribucion.resultadoOperativo = '150000.00'

    const datos = obtenerDistribucionRutas(
      distribucion,
    )

    expect(datos.perdidasRutas).toBe(50000)
    expect(datos.resultadoOperativo).toBe(150000)
  })

  test('maneja periodos sin rutas positivas', () => {
    const datos = obtenerDistribucionRutas({
      rutasPositivas: {
        total: '0.00',
        segmentos: [],
      },
    })

    expect(datos.segmentos).toEqual([])
    expect(datos.mensaje.tipo).toBe('neutral')
  })
})

describe('DashboardDistribucion', () => {
  test('renderiza la sección financiera', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Distribución financiera',
    )
  })

  test('renderiza las tres tarjetas', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Distribución del recaudo',
    )

    expect(contenedor.textContent).toContain(
      'Aprovechamiento de intereses',
    )

    expect(contenedor.textContent).toContain(
      'Participación por rutas',
    )
  })

  test('renderiza tres gráficas circulares', async () => {
    await renderizar()

    const graficas = contenedor.querySelectorAll(
      'svg[role="img"]',
    )

    expect(graficas).toHaveLength(3)
  })

  test('oculta la sección para cobradores', async () => {
    await renderizar({
      admin: false,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('no renderiza sin respuesta del servidor', async () => {
    await renderizar({
      distribucion: null,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('muestra las pérdidas de otras rutas', async () => {
    const distribucion = crearDistribucion()

    distribucion.perdidasRutas = '50000.00'
    distribucion.resultadoOperativo = '150000.00'

    await renderizar({
      distribucion,
    })

    expect(contenedor.textContent).toContain(
      'Pérdidas de otras rutas',
    )

    expect(contenedor.textContent).toContain(
      formatMontoCaja(150000),
    )
  })
})

describe('DashboardDona', () => {
  test('muestra el estado vacío', async () => {
    await act(async () => {
      root.render(
        createElement(DashboardDona, {
          segmentos: [],
        }),
      )
    })

    expect(contenedor.textContent).toContain(
      'Sin datos',
    )
  })

  test('permite seleccionar un segmento', async () => {
    const datos = obtenerDistribucionRecaudo(
      crearDistribucion().recaudo,
    )

    await act(async () => {
      root.render(
        createElement(DashboardDona, {
          titulo: 'Recaudo',
          segmentos: datos.segmentos,
          porcentajeCentral: 25,
          etiquetaCentral: 'Intereses',
        }),
      )
    })

    const botones = contenedor.querySelectorAll(
      'button',
    )

    expect(botones).toHaveLength(2)

    await act(async () => {
      botones[0].click()
    })

    expect(
      botones[0].getAttribute('aria-pressed'),
    ).toBe('true')

    await act(async () => {
      botones[0].click()
    })

    expect(
      botones[0].getAttribute('aria-pressed'),
    ).toBe('false')
  })
})
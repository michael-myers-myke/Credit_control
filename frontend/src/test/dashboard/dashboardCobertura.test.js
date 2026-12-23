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
  esRutaIndividual,
  obtenerDistribucionCobertura,
} from '../../features/dashboard/utils/dashboardCobertura'

import DashboardDistribucion from '../../features/dashboard/components/DashboardDistribucion'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

// ==========================================
// DATOS DE PRUEBA
// ==========================================

function crearDistribucion() {
  return {
    recaudo: {
      total: '928000.00',

      segmentos: [
        {
          clave: 'capitalRecuperado',
          monto: '824000.00',
          porcentaje: '88.79',
        },
        {
          clave: 'interesesRecaudados',
          monto: '104000.00',
          porcentaje: '11.21',
        },
      ],
    },

    intereses: {
      total: '104000.00',

      gastosTotales: '105000.00',

      gastosSinCubrir: '1000.00',

      segmentos: [
        {
          clave: 'gastosCubiertos',
          monto: '104000.00',
          porcentaje: '100.00',
        },
      ],
    },

    rutasPositivas: {
      total: '0.00',
      segmentos: [],
    },

    perdidasRutas: '1000.00',

    resultadoOperativo: '-1000.00',
  }
}

// ==========================================
// IDENTIFICACIÓN DE RUTAS
// ==========================================

describe('Identificación de ruta individual', () => {
  test('identifica una ruta numérica', () => {
    expect(esRutaIndividual(1)).toBe(true)
  })

  test('identifica una ruta enviada como texto', () => {
    expect(esRutaIndividual('25')).toBe(true)
  })

  test('reconoce la selección de todas las rutas', () => {
    expect(esRutaIndividual('')).toBe(false)
  })

  test('rechaza identificadores inexistentes', () => {
    expect(esRutaIndividual(null)).toBe(false)

    expect(esRutaIndividual(undefined)).toBe(false)
  })

  test('rechaza identificadores negativos o iguales a cero', () => {
    expect(esRutaIndividual(0)).toBe(false)

    expect(esRutaIndividual(-1)).toBe(false)
  })

  test('rechaza identificadores inválidos', () => {
    expect(esRutaIndividual('abc')).toBe(false)

    expect(esRutaIndividual(true)).toBe(false)

    expect(esRutaIndividual(1.5)).toBe(false)
  })
})

// ==========================================
// COBERTURA FINANCIERA
// ==========================================

describe('Distribución de cobertura de gastos', () => {
  test('calcula la cobertura de los datos actuales', () => {
    const resultado =
      obtenerDistribucionCobertura(
        crearDistribucion().intereses,
      )

    expect(resultado.total).toBe(105000)

    expect(resultado.porcentajeCentral).toBe(
      99.05,
    )

    expect(resultado.gastosCubiertos).toBe(
      104000,
    )

    expect(resultado.gastosSinCubrir).toBe(
      1000,
    )
  })

  test('genera dos segmentos cuando hay déficit', () => {
    const resultado =
      obtenerDistribucionCobertura(
        crearDistribucion().intereses,
      )

    expect(resultado.segmentos).toHaveLength(2)

    expect(resultado.segmentos[0]).toMatchObject({
      clave: 'gastosCubiertos',
      valor: 104000,
      porcentaje: 99.05,
    })

    expect(resultado.segmentos[1]).toMatchObject({
      clave: 'gastosSinCubrir',
      valor: 1000,
      porcentaje: 0.95,
    })
  })

  test('los porcentajes de los segmentos suman cien', () => {
    const resultado =
      obtenerDistribucionCobertura(
        crearDistribucion().intereses,
      )

    const total = resultado.segmentos.reduce(
      (suma, segmento) =>
        suma + segmento.porcentaje,
      0,
    )

    expect(total).toBeCloseTo(100, 2)
  })

  test('los montos de los segmentos coinciden con los gastos', () => {
    const resultado =
      obtenerDistribucionCobertura(
        crearDistribucion().intereses,
      )

    const total = resultado.segmentos.reduce(
      (suma, segmento) =>
        suma + segmento.valor,
      0,
    )

    expect(total).toBe(resultado.total)
  })

  test('genera una advertencia cuando existe déficit', () => {
    const resultado =
      obtenerDistribucionCobertura(
        crearDistribucion().intereses,
      )

    expect(resultado.mensaje.tipo).toBe(
      'advertencia',
    )

    expect(resultado.mensaje.texto).toContain(
      formatMontoCaja(1000),
    )
  })

  test('limita la cobertura al cien por ciento', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '500000.00',

        gastosTotales: '100000.00',
      })

    expect(resultado.porcentajeCentral).toBe(100)

    expect(resultado.gastosCubiertos).toBe(
      100000,
    )

    expect(resultado.gastosSinCubrir).toBe(0)

    expect(resultado.segmentos).toHaveLength(1)

    expect(resultado.mensaje.tipo).toBe(
      'positivo',
    )
  })

  test('identifica el punto de equilibrio', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '100000.00',

        gastosTotales: '100000.00',
      })

    expect(resultado.porcentajeCentral).toBe(100)

    expect(resultado.mensaje.tipo).toBe(
      'informativo',
    )

    expect(resultado.mensaje.texto).toContain(
      'exactamente',
    )
  })

  test('maneja gastos sin intereses recaudados', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '0.00',

        gastosTotales: '100000.00',
      })

    expect(resultado.porcentajeCentral).toBe(0)

    expect(resultado.gastosSinCubrir).toBe(
      100000,
    )

    expect(resultado.segmentos).toHaveLength(1)

    expect(resultado.segmentos[0].clave).toBe(
      'gastosSinCubrir',
    )
  })

  test('maneja períodos sin gastos', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '250000.00',

        gastosTotales: '0.00',
      })

    expect(resultado.total).toBe(0)

    expect(resultado.porcentajeCentral).toBeNull()

    expect(resultado.segmentos).toEqual([])

    expect(resultado.mensaje.texto).toContain(
      'No se registraron gastos',
    )
  })

  test('maneja períodos sin actividad financiera', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '0.00',

        gastosTotales: '0.00',
      })

    expect(resultado.segmentos).toEqual([])

    expect(resultado.porcentajeCentral).toBeNull()
  })

  test('maneja respuestas inexistentes', () => {
    const resultado =
      obtenerDistribucionCobertura(null)

    expect(resultado.total).toBeNull()

    expect(resultado.segmentos).toEqual([])

    expect(resultado.mensaje.tipo).toBe(
      'neutral',
    )
  })

  test('rechaza cantidades financieras inválidas', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: 'error',

        gastosTotales: '10000.00',
      })

    expect(resultado.total).toBeNull()

    expect(resultado.segmentos).toEqual([])
  })

  test('rechaza cantidades negativas', () => {
    const resultado =
      obtenerDistribucionCobertura({
        total: '-50000.00',

        gastosTotales: '10000.00',
      })

    expect(resultado.total).toBeNull()

    expect(resultado.segmentos).toEqual([])
  })
})

// ==========================================
// INTEGRACIÓN VISUAL
// ==========================================

describe('Distribución financiera adaptativa', () => {
  let contenedor
  let root

  const entornoAnterior =
    globalThis.IS_REACT_ACT_ENVIRONMENT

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
      entornoAnterior
  })

  async function renderizar(propiedades = {}) {
    await act(async () => {
      root.render(
        createElement(DashboardDistribucion, {
          admin: true,

          distribucion: crearDistribucion(),

          rutaId: '',

          ...propiedades,
        }),
      )
    })
  }

  test('muestra participación en la consulta general', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Participación por rutas',
    )

    expect(contenedor.textContent).not.toContain(
      'Cobertura de gastos',
    )
  })

  test('muestra cobertura al seleccionar una ruta', async () => {
    await renderizar({
      rutaId: '1',
    })

    expect(contenedor.textContent).toContain(
      'Cobertura de gastos',
    )

    expect(contenedor.textContent).not.toContain(
      'Participación por rutas',
    )
  })

  test('oculta las pérdidas de otras rutas en la consulta individual', async () => {
    await renderizar({
      rutaId: 1,
    })

    expect(contenedor.textContent).not.toContain(
      'Pérdidas de otras rutas',
    )
  })

  test('muestra el porcentaje de cobertura calculado', async () => {
    await renderizar({
      rutaId: 1,
    })

    expect(contenedor.textContent).toContain(
      '99,05 %',
    )

    expect(contenedor.textContent).toContain(
      '0,95 %',
    )
  })

  test('mantiene las dos primeras gráficas', async () => {
    await renderizar({
      rutaId: 1,
    })

    expect(contenedor.textContent).toContain(
      'Distribución del recaudo',
    )

    expect(contenedor.textContent).toContain(
      'Aprovechamiento de intereses',
    )
  })

  test('renderiza tres gráficas con la ruta seleccionada', async () => {
    await renderizar({
      rutaId: 1,
    })

    const graficas = contenedor.querySelectorAll(
      'svg[role="img"]',
    )

    expect(graficas).toHaveLength(3)
  })

  test('actualiza la tarjeta al cambiar de filtro', async () => {
    await renderizar({
      rutaId: '',
    })

    expect(contenedor.textContent).toContain(
      'Participación por rutas',
    )

    await renderizar({
      rutaId: '2',
    })

    expect(contenedor.textContent).toContain(
      'Cobertura de gastos',
    )

    expect(contenedor.textContent).not.toContain(
      'Participación por rutas',
    )

    await renderizar({
      rutaId: '',
    })

    expect(contenedor.textContent).toContain(
      'Participación por rutas',
    )
  })

  test('mantiene las restricciones para cobradores', async () => {
    await renderizar({
      admin: false,

      rutaId: 1,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('maneja rutas sin gastos registrados', async () => {
    const distribucion = crearDistribucion()

    distribucion.intereses.gastosTotales = '0.00'

    distribucion.intereses.gastosSinCubrir = '0.00'

    distribucion.intereses.segmentos = [
      {
        clave: 'resultadoPositivo',

        monto: '104000.00',

        porcentaje: '100.00',
      },
    ]

    await renderizar({
      rutaId: 1,

      distribucion,
    })

    expect(contenedor.textContent).toContain(
      'No se registraron gastos',
    )
  })
})
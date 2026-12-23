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
  calcularCoberturaGastos,
  calcularInteresesConservados,
  formatearPorcentajeBalance,
  obtenerMensajeBalance,
  obtenerProgresoBalance,
} from '../../features/dashboard/utils/dashboardBalance'

import DashboardBalance from '../../features/dashboard/components/DashboardBalance'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

function crearResumen({
  intereses = 104000,
  gastos = 105000,
  resultado = -1000,
  anterior = 0,
  distintaDuracion = false,
} = {}) {
  return {
    actual: {
      general: {
        interesesRecaudados: String(intereses),
        gastos: String(gastos),
        resultadoOperativo: String(resultado),
      },
    },

    anterior: anterior === null
      ? null
      : {
          general: {
            resultadoOperativo: String(anterior),
          },
        },

    variacion: {
      distintaDuracion,
    },
  }
}

describe('Cobertura de gastos', () => {
  test('calcula la cobertura de los datos actuales', () => {
    expect(
      calcularCoberturaGastos(104000, 105000),
    ).toBe(99.05)
  })

  test('calcula una cobertura del 50 por ciento', () => {
    expect(
      calcularCoberturaGastos(50000, 100000),
    ).toBe(50)
  })

  test('limita la cobertura al 100 por ciento', () => {
    expect(
      calcularCoberturaGastos(250000, 100000),
    ).toBe(100)
  })

  test('permite intereses iguales a cero', () => {
    expect(
      calcularCoberturaGastos(0, 100000),
    ).toBe(0)
  })

  test('evita divisiones entre cero', () => {
    expect(
      calcularCoberturaGastos(100000, 0),
    ).toBeNull()
  })

  test('rechaza cantidades inexistentes', () => {
    expect(
      calcularCoberturaGastos(null, 100000),
    ).toBeNull()
  })
})

describe('Intereses conservados', () => {
  test('calcula correctamente los intereses disponibles', () => {
    expect(
      calcularInteresesConservados(
        3000000,
        500000,
      ),
    ).toBe(83.33)
  })

  test('conserva el 100 por ciento sin gastos', () => {
    expect(
      calcularInteresesConservados(500000, 0),
    ).toBe(100)
  })

  test('limita a cero los resultados negativos', () => {
    expect(
      calcularInteresesConservados(
        100000,
        150000,
      ),
    ).toBe(0)
  })

  test('evita dividir entre cero', () => {
    expect(
      calcularInteresesConservados(0, 100000),
    ).toBeNull()
  })

  test('acepta cantidades financieras en texto', () => {
    expect(
      calcularInteresesConservados(
        '200000.00',
        '50000.00',
      ),
    ).toBe(75)
  })
})

describe('Formato de porcentajes', () => {
  test('mantiene dos decimales', () => {
    expect(
      formatearPorcentajeBalance(80),
    ).toBe('80,00 %')
  })

  test('utiliza formato colombiano', () => {
    expect(
      formatearPorcentajeBalance(99.05),
    ).toBe('99,05 %')
  })

  test('maneja porcentajes inexistentes', () => {
    expect(
      formatearPorcentajeBalance(null),
    ).toBe('—')
  })
})

describe('Progreso financiero', () => {
  test('muestra cobertura cuando existen pérdidas', () => {
    const progreso = obtenerProgresoBalance({
      interesesRecaudados: '104000',
      gastos: '105000',
    })

    expect(progreso.tipo).toBe('cobertura')
    expect(progreso.porcentaje).toBe(99.05)

    expect(progreso.etiqueta).toBe(
      'Cobertura de gastos',
    )
  })

  test('muestra intereses conservados cuando hay ganancias', () => {
    const progreso = obtenerProgresoBalance({
      interesesRecaudados: '200000',
      gastos: '50000',
    })

    expect(progreso.tipo).toBe('positivo')
    expect(progreso.porcentaje).toBe(75)
  })

  test('identifica el punto de equilibrio', () => {
    const progreso = obtenerProgresoBalance({
      interesesRecaudados: '100000',
      gastos: '100000',
    })

    expect(progreso.tipo).toBe('equilibrio')
    expect(progreso.porcentaje).toBe(100)
  })

  test('oculta el progreso cuando no hay actividad', () => {
    const progreso = obtenerProgresoBalance({
      interesesRecaudados: '0',
      gastos: '0',
    })

    expect(progreso).toBeNull()
  })

  test('maneja gastos sin intereses', () => {
    const progreso = obtenerProgresoBalance({
      interesesRecaudados: '0',
      gastos: '50000',
    })

    expect(progreso.tipo).toBe('cobertura')
    expect(progreso.porcentaje).toBe(0)
  })
})

describe('Mensajes inteligentes de balance', () => {
  test('identifica el valor faltante para alcanzar el equilibrio', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen(),
    )

    expect(mensaje.tipo).toBe('negativo')

    expect(mensaje.texto).toContain(
      formatMontoCaja(1000),
    )

    expect(mensaje.texto).toContain(
      'punto de equilibrio',
    )
  })

  test('reconoce la recuperación financiera', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 900000,
        gastos: 100000,
        resultado: 800000,
        anterior: -500000,
      }),
    )

    expect(mensaje.tipo).toBe('recuperacion')

    expect(mensaje.texto).toContain(
      'Recuperación financiera',
    )
  })

  test('reconoce el crecimiento financiero', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 900000,
        gastos: 100000,
        resultado: 800000,
        anterior: 500000,
      }),
    )

    expect(mensaje.tipo).toBe('crecimiento')

    expect(mensaje.texto).toContain(
      formatMontoCaja(300000),
    )
  })

  test('reconoce una disminución de resultados', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 600000,
        gastos: 100000,
        resultado: 500000,
        anterior: 800000,
      }),
    )

    expect(mensaje.tipo).toBe('disminucion')

    expect(mensaje.texto).toContain(
      formatMontoCaja(300000),
    )
  })

  test('reconoce una reducción de pérdidas', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 100000,
        gastos: 200000,
        resultado: -100000,
        anterior: -500000,
      }),
    )

    expect(mensaje.tipo).toBe('mejora')

    expect(mensaje.texto).toContain(
      formatMontoCaja(400000),
    )
  })

  test('reconoce el punto de equilibrio con actividad', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 100000,
        gastos: 100000,
        resultado: 0,
      }),
    )

    expect(mensaje.tipo).toBe('equilibrio')
  })

  test('evita reconocimientos cuando no hay actividad', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 0,
        gastos: 0,
        resultado: 0,
      }),
    )

    expect(mensaje.tipo).toBe('neutral')
  })

  test('reconoce resultados estables', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 600000,
        gastos: 100000,
        resultado: 500000,
        anterior: 500000,
      }),
    )

    expect(mensaje.tipo).toBe('estable')
  })

  test('maneja resultados positivos sin comparación', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 600000,
        gastos: 100000,
        resultado: 500000,
        anterior: null,
      }),
    )

    expect(mensaje.tipo).toBe('positivo')
  })

  test('evita comparaciones de periodos con diferente duración', () => {
    const mensaje = obtenerMensajeBalance(
      crearResumen({
        intereses: 600000,
        gastos: 100000,
        resultado: 500000,
        anterior: 100000,
        distintaDuracion: true,
      }),
    )

    expect(mensaje.tipo).toBe('positivo')

    expect(mensaje.texto).not.toContain(
      'período anterior',
    )
  })

  test('maneja información financiera inexistente', () => {
    const mensaje = obtenerMensajeBalance(null)

    expect(mensaje.tipo).toBe('neutral')
  })
})

describe('DashboardBalance', () => {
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
        createElement(DashboardBalance, {
          admin: true,
          resumen: crearResumen(),
          ...propiedades,
        }),
      )
    })
  }

  test('renderiza la cobertura de gastos', async () => {
    await renderizar()

    expect(contenedor.textContent).toContain(
      'Cobertura de gastos',
    )

    expect(contenedor.textContent).toContain(
      '99,05 %',
    )
  })

  test('establece el valor accesible de la barra', async () => {
    await renderizar()

    const barra = contenedor.querySelector(
      '[role="meter"]',
    )

    expect(barra).not.toBeNull()

    expect(
      barra.getAttribute('aria-valuenow'),
    ).toBe('99.05')
  })

  test('muestra el progreso positivo', async () => {
    await renderizar({
      resumen: crearResumen({
        intereses: 2000000,
        gastos: 350000,
        resultado: 1650000,
      }),
    })

    expect(contenedor.textContent).toContain(
      'Intereses después de gastos',
    )

    expect(contenedor.textContent).toContain(
      '82,50 %',
    )
  })

  test('oculta la información para cobradores', async () => {
    await renderizar({
      admin: false,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('oculta el componente sin resumen', async () => {
    await renderizar({
      resumen: null,
    })

    expect(contenedor.textContent).toBe('')
  })

  test('oculta la barra cuando no existe actividad', async () => {
    await renderizar({
      resumen: crearResumen({
        intereses: 0,
        gastos: 0,
        resultado: 0,
      }),
    })

    expect(
      contenedor.querySelector('[role="meter"]'),
    ).toBeNull()
  })
})
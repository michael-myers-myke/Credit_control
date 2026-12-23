import { describe, expect, test } from 'vitest'

import {
  obtenerIndicadoresEvolucion,
  obtenerIndicadorInicial,
  prepararEvolucion,
  tieneDatosEvolucion,
  tieneComparacion,
  obtenerMejorDia,
  prepararDistribucion,
  prepararDistribucionRutas,
  formatearMontoCompacto,
} from '../../features/dashboard/utils/dashboardGraficas'

describe('Indicadores de evolución financiera', () => {
  test('el administrador tiene acceso a cinco indicadores', () => {
    const indicadores = obtenerIndicadoresEvolucion(true)

    expect(indicadores).toHaveLength(5)
  })

  test('el cobrador solo puede consultar recaudo y gastos', () => {
    const indicadores = obtenerIndicadoresEvolucion(false)

    expect(
      indicadores.map((item) => item.clave),
    ).toEqual([
      'recaudado',
      'gastos',
    ])
  })

  test('selecciona el resultado operativo para el administrador', () => {
    expect(obtenerIndicadorInicial(true)).toBe(
      'resultadoOperativo',
    )
  })

  test('selecciona el recaudo para el cobrador', () => {
    expect(obtenerIndicadorInicial(false)).toBe(
      'recaudado',
    )
  })
})

describe('Preparación de la evolución financiera', () => {
  const evolucion = {
    actual: [
      {
        fecha: '2026-01-01',
        recaudado: '150000.00',
        resultadoOperativo: '50000.00',
        gastos: '20000.00',
      },
      {
        fecha: '2026-01-02',
        recaudado: '250000.00',
        resultadoOperativo: '90000.00',
        gastos: '10000.00',
      },
    ],
    anterior: [
      {
        fecha: '2025-12-01',
        recaudado: '100000.00',
        resultadoOperativo: '30000.00',
        gastos: '15000.00',
      },
    ],
  }

  test('convierte valores financieros a números', () => {
    const datos = prepararEvolucion(
      evolucion,
      'recaudado',
      true,
    )

    expect(datos[0].actual).toBe(150000)
    expect(datos[0].anterior).toBe(100000)
  })

  test('conserva las fechas originales de ambos periodos', () => {
    const datos = prepararEvolucion(
      evolucion,
      'recaudado',
      true,
    )

    expect(datos[0].fechaActual).toBe('2026-01-01')
    expect(datos[0].fechaAnterior).toBe('2025-12-01')
  })

  test('conserva los días sin comparación como null', () => {
    const datos = prepararEvolucion(
      evolucion,
      'recaudado',
      true,
    )

    expect(datos).toHaveLength(2)
    expect(datos[1].actual).toBe(250000)
    expect(datos[1].anterior).toBeNull()
    expect(datos[1].fechaAnterior).toBeNull()
  })

  test('permite consultar periodos sin comparación', () => {
    const datos = prepararEvolucion(
      {
        actual: evolucion.actual,
        anterior: null,
      },
      'recaudado',
      true,
    )

    expect(datos).toHaveLength(2)
    expect(tieneComparacion(datos)).toBe(false)
  })

  test('rechaza indicadores restringidos para cobradores', () => {
    const datos = prepararEvolucion(
      evolucion,
      'resultadoOperativo',
      false,
    )

    expect(datos).toEqual([])
  })

  test('rechaza indicadores desconocidos', () => {
    expect(
      prepararEvolucion(
        evolucion,
        'indicadorInexistente',
        true,
      ),
    ).toEqual([])
  })

  test('maneja respuestas inexistentes', () => {
    expect(
      prepararEvolucion(null, 'recaudado', true),
    ).toEqual([])
  })

  test('conserva los resultados financieros negativos', () => {
    const datos = prepararEvolucion(
      {
        actual: [
          {
            fecha: '2026-01-01',
            resultadoOperativo: '-35000.00',
          },
        ],
      },
      'resultadoOperativo',
      true,
    )

    expect(datos[0].actual).toBe(-35000)
  })

  test('distingue un valor cero de un dato ausente', () => {
    const datos = prepararEvolucion(
      {
        actual: [
          {
            fecha: '2026-01-01',
            recaudado: '0.00',
          },
          {
            fecha: '2026-01-02',
            recaudado: null,
          },
        ],
      },
      'recaudado',
      true,
    )

    expect(datos[0].actual).toBe(0)
    expect(datos[1].actual).toBeNull()
    expect(tieneDatosEvolucion(datos)).toBe(true)
  })

  test('detecta una comparación disponible', () => {
    const datos = prepararEvolucion(
      evolucion,
      'recaudado',
      true,
    )

    expect(tieneComparacion(datos)).toBe(true)
  })

  test('detecta gráficas sin información', () => {
    expect(tieneDatosEvolucion([])).toBe(false)

    expect(
      tieneDatosEvolucion([
        {
          actual: null,
          anterior: null,
        },
      ]),
    ).toBe(false)
  })

  test('identifica el día con mayor recaudo', () => {
    const datos = prepararEvolucion(
      evolucion,
      'recaudado',
      true,
    )

    const mejorDia = obtenerMejorDia(
      datos,
      'recaudado',
    )

    expect(mejorDia.fechaActual).toBe('2026-01-02')
    expect(mejorDia.actual).toBe(250000)
  })

  test('identifica el día con menores gastos', () => {
    const datos = prepararEvolucion(
      evolucion,
      'gastos',
      true,
    )

    const mejorDia = obtenerMejorDia(
      datos,
      'gastos',
    )

    expect(mejorDia.fechaActual).toBe('2026-01-02')
    expect(mejorDia.actual).toBe(10000)
  })
})

describe('Distribución financiera', () => {
  test('prepara la distribución del recaudo', () => {
    const distribucion = prepararDistribucion({
      segmentos: [
        {
          clave: 'capitalRecuperado',
          monto: '800000.00',
          porcentaje: '80.00',
        },
        {
          clave: 'interesesRecaudados',
          monto: '200000.00',
          porcentaje: '20.00',
        },
      ],
    })

    expect(distribucion).toHaveLength(2)

    expect(distribucion[0]).toMatchObject({
      nombre: 'Capital recuperado',
      valor: 800000,
      porcentaje: 80,
    })

    expect(distribucion[1]).toMatchObject({
      nombre: 'Intereses recaudados',
      valor: 200000,
      porcentaje: 20,
    })
  })

  test('excluye segmentos con montos iguales a cero', () => {
    const distribucion = prepararDistribucion({
      segmentos: [
        {
          clave: 'gastosCubiertos',
          monto: '0.00',
          porcentaje: '0.00',
        },
      ],
    })

    expect(distribucion).toEqual([])
  })

  test('ignora segmentos desconocidos', () => {
    const distribucion = prepararDistribucion({
      segmentos: [
        {
          clave: 'desconocido',
          monto: '100000.00',
        },
      ],
    })

    expect(distribucion).toEqual([])
  })

  test('maneja distribuciones inexistentes', () => {
    expect(prepararDistribucion(null)).toEqual([])
    expect(prepararDistribucionRutas(null)).toEqual([])
  })

  test('ordena las rutas por contribución descendente', () => {
    const rutas = prepararDistribucionRutas({
      segmentos: [
        {
          rutaId: 1,
          nombre: 'Ruta A',
          monto: '300000.00',
          porcentaje: '30.00',
        },
        {
          rutaId: 2,
          nombre: 'Ruta B',
          monto: '700000.00',
          porcentaje: '70.00',
        },
      ],
    })

    expect(rutas[0].nombre).toBe('Ruta B')
    expect(rutas[0].valor).toBe(700000)
    expect(rutas[1].nombre).toBe('Ruta A')
    expect(rutas[0].color).not.toBe(rutas[1].color)
  })

  test('excluye rutas sin contribución positiva de la dona', () => {
    const rutas = prepararDistribucionRutas({
      segmentos: [
        {
          rutaId: 1,
          nombre: 'Ruta A',
          monto: '-50000.00',
        },
        {
          rutaId: 2,
          nombre: 'Ruta B',
          monto: '0.00',
        },
      ],
    })

    expect(rutas).toEqual([])
  })
})

describe('Formato compacto de cantidades', () => {
  test('formatea cantidades en miles', () => {
    expect(formatearMontoCompacto(850000)).toBe(
      '$850 mil',
    )
  })

  test('formatea cantidades en millones', () => {
    expect(formatearMontoCompacto(1500000)).toBe(
      '$1,5 M',
    )
  })

  test('conserva cantidades negativas', () => {
    expect(formatearMontoCompacto(-250000)).toBe(
      '$-250 mil',
    )
  })

  test('maneja cantidades inexistentes o inválidas', () => {
    expect(formatearMontoCompacto(null)).toBe('—')
    expect(formatearMontoCompacto('error')).toBe('—')
    expect(formatearMontoCompacto('')).toBe('—')
  })
})
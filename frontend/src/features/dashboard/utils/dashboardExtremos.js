export const COLORES_EVOLUCION = {
  positivo: '#16a34a',
  negativo: '#dc2626',
  neutral: '#64748b',
  anterior: '#94a3b8',
}

export const ETIQUETAS_EXTREMOS = {
  resultadoOperativo: {
    mayor: 'Mayor resultado diario',
    menor: 'Menor resultado diario',
  },

  recaudado: {
    mayor: 'Día de mayor recaudo',
    menor: 'Día de menor recaudo',
  },

  capitalRecuperado: {
    mayor: 'Mayor recuperación de capital',
    menor: 'Menor recuperación de capital',
  },

  interesesRecaudados: {
    mayor: 'Mayor recaudo de intereses',
    menor: 'Menor recaudo de intereses',
  },

  gastos: {
    mayor: 'Día de mayores gastos',
    menor: 'Día de menores gastos',
  },
}

export function obtenerExtremosEvolucion(datos) {
  if (!Array.isArray(datos)) {
    return {
      mayor: null,
      menor: null,
      cantidad: 0,
      iguales: false,
    }
  }

  const registros = datos.filter(
    (item) =>
      Number.isFinite(item?.actual) &&
      Boolean(item?.fechaActual),
  )

  if (!registros.length) {
    return {
      mayor: null,
      menor: null,
      cantidad: 0,
      iguales: false,
    }
  }

  let mayor = registros[0]
  let menor = registros[0]

  for (const registro of registros) {
    if (registro.actual > mayor.actual) {
      mayor = registro
    }

    if (registro.actual < menor.actual) {
      menor = registro
    }
  }

  return {
    mayor,
    menor,
    cantidad: registros.length,
    iguales: mayor.actual === menor.actual,
  }
}

export function obtenerEscalaEvolucion(datos) {
  const valores = []

  if (Array.isArray(datos)) {
    for (const registro of datos) {
      if (Number.isFinite(registro?.actual)) {
        valores.push(registro.actual)
      }

      if (Number.isFinite(registro?.anterior)) {
        valores.push(registro.anterior)
      }
    }
  }

  if (!valores.length) {
    return {
      minimo: 0,
      maximo: 1,
      tieneNegativos: false,
      tienePositivos: false,
    }
  }

  const minimo = Math.min(0, ...valores)
  const maximo = Math.max(0, ...valores)

  return {
    minimo,
    maximo: minimo === 0 && maximo === 0
      ? 1
      : maximo,
    tieneNegativos: minimo < 0,
    tienePositivos: maximo > 0,
  }
}

export function calcularPuntoEquilibrio(datos) {
  if (!Array.isArray(datos)) {
    return 1
  }

  const valores = datos
    .map((item) => item?.actual)
    .filter(Number.isFinite)

  if (!valores.length) {
    return 1
  }

  const maximo = Math.max(0, ...valores)
  const minimo = Math.min(0, ...valores)

  if (minimo >= 0) {
    return 1
  }

  if (maximo <= 0) {
    return 0
  }

  const posicion = maximo / (maximo - minimo)

  return Math.max(
    0,
    Math.min(1, posicion),
  )
}

export function obtenerColorResultado(valor) {
  if (!Number.isFinite(valor) || valor === 0) {
    return COLORES_EVOLUCION.neutral
  }

  return valor > 0
    ? COLORES_EVOLUCION.positivo
    : COLORES_EVOLUCION.negativo
}

export function obtenerEstiloGrafica(
  datos,
  indicador,
  colorOriginal,
) {
  if (indicador !== 'resultadoOperativo') {
    return {
      bicolor: false,
      color: colorOriginal,
      equilibrio: 1,
    }
  }

  const valores = Array.isArray(datos)
    ? datos
        .map((item) => item?.actual)
        .filter(Number.isFinite)
    : []

  const positivos = valores.some(
    (valor) => valor > 0,
  )

  const negativos = valores.some(
    (valor) => valor < 0,
  )

  if (positivos && negativos) {
    return {
      bicolor: true,
      color: COLORES_EVOLUCION.positivo,
      equilibrio: calcularPuntoEquilibrio(datos),
    }
  }

  if (negativos) {
    return {
      bicolor: false,
      color: COLORES_EVOLUCION.negativo,
      equilibrio: 0,
    }
  }

  if (positivos) {
    return {
      bicolor: false,
      color: COLORES_EVOLUCION.positivo,
      equilibrio: 1,
    }
  }

  return {
    bicolor: false,
    color: COLORES_EVOLUCION.neutral,
    equilibrio: 1,
  }
}
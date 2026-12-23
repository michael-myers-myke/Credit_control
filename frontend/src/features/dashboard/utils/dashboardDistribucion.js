import {
  prepararDistribucion,
  prepararDistribucionRutas,
} from './dashboardGraficas'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

function numeroFinanciero(valor) {
  if (
    valor === null ||
    valor === undefined ||
    !['number', 'string'].includes(typeof valor)
  ) {
    return null
  }

  if (typeof valor === 'string' && !valor.trim()) {
    return null
  }

  const numero = Number(valor)

  return Number.isFinite(numero) ? numero : null
}

export function formatearPorcentajeDistribucion(valor) {
  const numero = numeroFinanciero(valor)

  if (numero === null) {
    return '—'
  }

  return `${new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numero)} %`
}

export function obtenerDistribucionRecaudo(distribucion) {
  const segmentos = prepararDistribucion(distribucion)

  const total = numeroFinanciero(distribucion?.total)

  const intereses = segmentos.find(
    (item) => item.clave === 'interesesRecaudados',
  )

  const capital = segmentos.find(
    (item) => item.clave === 'capitalRecuperado',
  )

  const porcentaje = intereses
    ? intereses.porcentaje
    : 0

  let mensaje = {
    tipo: 'neutral',
    texto: 'Aún no hay recaudos registrados en este periodo.',
  }

  if (total > 0 && intereses && porcentaje !== null) {
    mensaje = {
      tipo: 'positivo',
      texto: `El ${formatearPorcentajeDistribucion(
        porcentaje,
      )} de tu recaudo corresponde a intereses.`,
    }
  } else if (total > 0 && capital && !intereses) {
    mensaje = {
      tipo: 'informativo',
      texto: 'El recaudo registrado corresponde a recuperación de capital.',
    }
  } else if (total > 0) {
    mensaje = {
      tipo: 'neutral',
      texto: 'Consulta la composición del recaudo registrado.',
    }
  }

  return {
    total,
    segmentos,
    porcentajeCentral: total > 0 ? porcentaje : null,
    etiquetaCentral: 'Intereses',
    mensaje,
  }
}

export function obtenerDistribucionIntereses(distribucion) {
  const segmentos = prepararDistribucion(distribucion)

  const total = numeroFinanciero(distribucion?.total)

  const gastosTotales = numeroFinanciero(
    distribucion?.gastosTotales,
  )

  const gastosSinCubrir = numeroFinanciero(
    distribucion?.gastosSinCubrir,
  )

  const resultado = segmentos.find(
    (item) => item.clave === 'resultadoPositivo',
  )

  const porcentaje = resultado
    ? resultado.porcentaje
    : 0

  let mensaje = {
    tipo: 'neutral',
    texto: 'Aún no hay intereses recaudados en este periodo.',
  }

  if (gastosSinCubrir > 0) {
    mensaje = {
      tipo: 'advertencia',
      texto: `Los gastos superan los intereses en ${formatMontoCaja(
        gastosSinCubrir,
      )}.`,
    }
  } else if (
    total > 0 &&
    resultado &&
    porcentaje !== null
  ) {
    mensaje = {
      tipo: 'positivo',
      texto: `Conservaste el ${formatearPorcentajeDistribucion(
        porcentaje,
      )} de tus intereses después de cubrir los gastos.`,
    }
  } else if (
    total > 0 &&
    gastosTotales === total
  ) {
    mensaje = {
      tipo: 'informativo',
      texto: 'Los intereses recaudados cubrieron exactamente los gastos.',
    }
  } else if (total > 0) {
    mensaje = {
      tipo: 'neutral',
      texto: 'Consulta la distribución de los intereses recaudados.',
    }
  }

  return {
    total,
    segmentos,
    gastosTotales,
    gastosSinCubrir,
    porcentajeCentral: total > 0 ? porcentaje : null,
    etiquetaCentral: 'Resultado',
    mensaje,
  }
}

export function obtenerDistribucionRutas(distribucion) {
  const segmentos = prepararDistribucionRutas(
    distribucion?.rutasPositivas,
  )

  const total = numeroFinanciero(
    distribucion?.rutasPositivas?.total,
  )

  const perdidasRutas = numeroFinanciero(
    distribucion?.perdidasRutas,
  )

  const resultadoOperativo = numeroFinanciero(
    distribucion?.resultadoOperativo,
  )

  const principal = segmentos[0] ?? null

  let mensaje = {
    tipo: 'neutral',
    texto: 'No hay rutas con resultados positivos en este periodo.',
  }

  if (principal) {
    const lideres = segmentos.filter(
      (item) => item.valor === principal.valor,
    )

    if (lideres.length > 1) {
      mensaje = {
        tipo: 'informativo',
        texto: `${lideres.length} rutas comparten la mayor contribución positiva.`,
      }
    } else if (principal.porcentaje !== null) {
      mensaje = {
        tipo: 'destacado',
        texto: `${principal.nombre} aporta el ${formatearPorcentajeDistribucion(
          principal.porcentaje,
        )} de los resultados positivos.`,
      }
    } else {
      mensaje = {
        tipo: 'informativo',
        texto: `${principal.nombre} registra la mayor contribución positiva.`,
      }
    }
  }

  return {
    total,
    segmentos,
    perdidasRutas,
    resultadoOperativo,
    porcentajeCentral: principal?.porcentaje ?? null,
    etiquetaCentral: 'Mayor aporte',
    mensaje,
  }
}
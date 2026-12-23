import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

function convertirNumero(valor) {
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

function redondear(valor) {
  return Math.round(valor * 100) / 100
}

function limitarPorcentaje(valor) {
  return Math.max(
    0,
    Math.min(100, redondear(valor)),
  )
}

export function formatearPorcentajeBalance(valor) {
  const numero = convertirNumero(valor)

  if (numero === null) {
    return '—'
  }

  return `${new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero)} %`
}

export function calcularCoberturaGastos(
  intereses,
  gastos,
) {
  const ingresos = convertirNumero(intereses)
  const egresos = convertirNumero(gastos)

  if (
    ingresos === null ||
    egresos === null ||
    ingresos < 0 ||
    egresos <= 0
  ) {
    return null
  }

  return limitarPorcentaje(
    (ingresos / egresos) * 100,
  )
}

export function calcularInteresesConservados(
  intereses,
  gastos,
) {
  const ingresos = convertirNumero(intereses)
  const egresos = convertirNumero(gastos)

  if (
    ingresos === null ||
    egresos === null ||
    ingresos <= 0 ||
    egresos < 0
  ) {
    return null
  }

  return limitarPorcentaje(
    ((ingresos - egresos) / ingresos) * 100,
  )
}

export function obtenerProgresoBalance(general) {
  const intereses = convertirNumero(
    general?.interesesRecaudados,
  )

  const gastos = convertirNumero(
    general?.gastos,
  )

  if (
    intereses === null ||
    gastos === null ||
    intereses < 0 ||
    gastos < 0
  ) {
    return null
  }

  if (intereses === 0 && gastos === 0) {
    return null
  }

  if (gastos >= intereses && gastos > 0) {
    return {
      etiqueta: 'Cobertura de gastos',

      porcentaje: calcularCoberturaGastos(
        intereses,
        gastos,
      ),

      tipo: intereses === gastos
        ? 'equilibrio'
        : 'cobertura',
    }
  }

  return {
    etiqueta: 'Intereses después de gastos',

    porcentaje: calcularInteresesConservados(
      intereses,
      gastos,
    ),

    tipo: 'positivo',
  }
}

export function obtenerMensajeBalance(resumen) {
  const general = resumen?.actual?.general

  const resultado = convertirNumero(
    general?.resultadoOperativo,
  )

  const intereses = convertirNumero(
    general?.interesesRecaudados,
  )

  const gastos = convertirNumero(
    general?.gastos,
  )

  const anterior = convertirNumero(
    resumen?.anterior?.general?.resultadoOperativo,
  )

  const distintaDuracion =
    resumen?.variacion?.distintaDuracion === true

  const comparable =
    anterior !== null &&
    !distintaDuracion

  if (resultado === null) {
    return {
      tipo: 'neutral',
      texto: 'Información financiera no disponible.',
    }
  }

  const diferencia = comparable
    ? redondear(resultado - anterior)
    : null

  if (resultado < 0) {
    if (
      comparable &&
      anterior < 0 &&
      diferencia > 0
    ) {
      return {
        tipo: 'mejora',

        texto: `Redujiste tus pérdidas en ${formatMontoCaja(
          diferencia,
        )} respecto al período anterior.`,
      }
    }

    return {
      tipo: 'negativo',

      texto: `Te faltaron ${formatMontoCaja(
        Math.abs(resultado),
      )} para alcanzar el punto de equilibrio.`,
    }
  }

  if (resultado === 0) {
    if (
      intereses !== null &&
      gastos !== null &&
      intereses > 0 &&
      intereses === gastos
    ) {
      return {
        tipo: 'equilibrio',

        texto: 'Alcanzaste el punto de equilibrio. Los intereses cubrieron todos los gastos.',
      }
    }

    return {
      tipo: 'neutral',

      texto: 'Todavía no hay resultado operativo en este período.',
    }
  }

  if (comparable && anterior < 0) {
    return {
      tipo: 'recuperacion',

      texto: `¡Recuperación financiera! Pasaste de pérdidas a un resultado positivo de ${formatMontoCaja(
        resultado,
      )}.`,
    }
  }

  if (comparable && anterior === 0) {
    return {
      tipo: 'positivo',

      texto: `Generaste ${formatMontoCaja(
        resultado,
      )} de resultado operativo en este período.`,
    }
  }

  if (
    comparable &&
    anterior > 0 &&
    diferencia > 0
  ) {
    return {
      tipo: 'crecimiento',

      texto: `Tu resultado mejoró en ${formatMontoCaja(
        diferencia,
      )} respecto al período anterior.`,
    }
  }

  if (
    comparable &&
    diferencia < 0
  ) {
    return {
      tipo: 'disminucion',

      texto: `Tu resultado disminuyó en ${formatMontoCaja(
        Math.abs(diferencia),
      )} respecto al período anterior.`,
    }
  }

  if (
    comparable &&
    diferencia === 0
  ) {
    return {
      tipo: 'estable',

      texto: 'Mantuviste el mismo resultado operativo del período anterior.',
    }
  }

  return {
    tipo: 'positivo',

    texto: `Obtuviste un resultado operativo positivo de ${formatMontoCaja(
      resultado,
    )}.`,
  }
}
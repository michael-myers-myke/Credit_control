import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

import {
  calcularCoberturaGastos,
} from './dashboardBalance'

// ==========================================
// CONVERSIÓN DE VALORES
// ==========================================

function convertirNumero(valor) {
  if (
    valor === null ||
    valor === undefined ||
    !['string', 'number'].includes(typeof valor)
  ) {
    return null
  }

  if (
    typeof valor === 'string' &&
    !valor.trim()
  ) {
    return null
  }

  const numero = Number(valor)

  return Number.isFinite(numero)
    ? numero
    : null
}

// ==========================================
// REDONDEO MONETARIO
// ==========================================

function redondear(valor) {
  return Math.round(valor * 100) / 100
}

// ==========================================
// IDENTIFICAR UNA RUTA ESPECÍFICA
// ==========================================

export function esRutaIndividual(rutaId) {
  if (
    rutaId === null ||
    rutaId === undefined ||
    rutaId === ''
  ) {
    return false
  }

  if (
    typeof rutaId !== 'string' &&
    typeof rutaId !== 'number'
  ) {
    return false
  }

  if (
    typeof rutaId === 'string' &&
    !/^\d+$/.test(rutaId)
  ) {
    return false
  }

  const numero = Number(rutaId)

  return (
    Number.isSafeInteger(numero) &&
    numero > 0
  )
}

// ==========================================
// COBERTURA SIN INFORMACIÓN
// ==========================================

function coberturaVacia() {
  return {
    total: null,

    segmentos: [],

    porcentajeCentral: null,

    etiquetaCentral: 'Cobertura',

    gastosCubiertos: null,

    gastosSinCubrir: null,

    mensaje: {
      tipo: 'neutral',

      texto: 'No hay información suficiente para calcular la cobertura.',
    },
  }
}

// ==========================================
// PREPARAR DISTRIBUCIÓN DE COBERTURA
// ==========================================

export function obtenerDistribucionCobertura(
  distribucion,
) {
  const intereses = convertirNumero(
    distribucion?.total,
  )

  const gastos = convertirNumero(
    distribucion?.gastosTotales,
  )

  if (
    intereses === null ||
    gastos === null ||
    intereses < 0 ||
    gastos < 0
  ) {
    return coberturaVacia()
  }

  // Sin gastos registrados

  if (gastos === 0) {
    return {
      total: 0,

      segmentos: [],

      porcentajeCentral: null,

      etiquetaCentral: 'Cobertura',

      gastosCubiertos: 0,

      gastosSinCubrir: 0,

      mensaje: {
        tipo: 'informativo',

        texto: 'No se registraron gastos durante este período.',
      },
    }
  }

  // Distribución monetaria

  const gastosCubiertos = redondear(
    Math.min(intereses, gastos),
  )

  const gastosSinCubrir = redondear(
    Math.max(0, gastos - intereses),
  )

  // Porcentaje de cobertura

  const porcentajeCubierto =
    calcularCoberturaGastos(
      intereses,
      gastos,
    )

  const porcentajePendiente = redondear(
    100 - porcentajeCubierto,
  )

  const segmentos = []

  // Gastos cubiertos

  if (gastosCubiertos > 0) {
    segmentos.push({
      clave: 'gastosCubiertos',

      nombre: 'Gastos cubiertos',

      valor: gastosCubiertos,

      porcentaje: porcentajeCubierto,

      color: '#16a34a',
    })
  }

  // Gastos pendientes

  if (gastosSinCubrir > 0) {
    segmentos.push({
      clave: 'gastosSinCubrir',

      nombre: 'Gastos sin cubrir',

      valor: gastosSinCubrir,

      porcentaje: porcentajePendiente,

      color: '#dc2626',
    })
  }

  // Mensaje financiero

  let mensaje

  if (gastosSinCubrir > 0) {
    mensaje = {
      tipo: 'advertencia',

      texto: `Faltaron ${formatMontoCaja(
        gastosSinCubrir,
      )} para cubrir todos los gastos.`,
    }
  } else if (intereses === gastos) {
    mensaje = {
      tipo: 'informativo',

      texto: 'Los intereses cubrieron exactamente los gastos del período.',
    }
  } else {
    mensaje = {
      tipo: 'positivo',

      texto: 'Los intereses cubrieron el 100 % de los gastos del período.',
    }
  }

  return {
    total: gastos,

    segmentos,

    porcentajeCentral: porcentajeCubierto,

    etiquetaCentral: 'Cobertura',

    gastosCubiertos,

    gastosSinCubrir,

    mensaje,
  }
}
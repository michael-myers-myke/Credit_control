export const INDICADORES_EVOLUCION = [
  {
    clave: 'resultadoOperativo',
    nombre: 'Resultado operativo',
    color: '#16a34a',
    soloAdmin: true,
  },
  {
    clave: 'recaudado',
    nombre: 'Recaudado',
    color: '#4f46e5',
    soloAdmin: false,
  },
  {
    clave: 'capitalRecuperado',
    nombre: 'Capital recuperado',
    color: '#2563eb',
    soloAdmin: true,
  },
  {
    clave: 'interesesRecaudados',
    nombre: 'Intereses recaudados',
    color: '#0891b2',
    soloAdmin: true,
  },
  {
    clave: 'gastos',
    nombre: 'Gastos',
    color: '#dc2626',
    soloAdmin: false,
  },
]

export const COLORES_RUTAS = [
  '#4f46e5',
  '#16a34a',
  '#2563eb',
  '#f59e0b',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#0d9488',
]

const SEGMENTOS_FINANCIEROS = {
  capitalRecuperado: {
    nombre: 'Capital recuperado',
    color: '#4f46e5',
  },
  interesesRecaudados: {
    nombre: 'Intereses recaudados',
    color: '#16a34a',
  },
  gastosCubiertos: {
    nombre: 'Gastos cubiertos',
    color: '#f59e0b',
  },
  resultadoPositivo: {
    nombre: 'Resultado positivo',
    color: '#16a34a',
  },
}

function convertirNumero(valor) {
  if (
    valor === null ||
    valor === undefined ||
    !['string', 'number'].includes(typeof valor)
  ) {
    return null
  }

  if (typeof valor === 'string' && !valor.trim()) {
    return null
  }

  const numero = Number(valor)

  return Number.isFinite(numero) ? numero : null
}

export function obtenerIndicadoresEvolucion(admin) {
  return INDICADORES_EVOLUCION.filter(
    (indicador) => admin || !indicador.soloAdmin,
  )
}

export function obtenerIndicadorInicial(admin) {
  return admin ? 'resultadoOperativo' : 'recaudado'
}

export function prepararEvolucion(
  evolucion,
  indicador,
  admin = false,
) {
  const permitido = obtenerIndicadoresEvolucion(admin).some(
    (item) => item.clave === indicador,
  )

  if (!permitido) {
    return []
  }

  const actual = Array.isArray(evolucion?.actual)
    ? evolucion.actual
    : []

  const anterior = Array.isArray(evolucion?.anterior)
    ? evolucion.anterior
    : []

  const longitud = Math.max(
    actual.length,
    anterior.length,
  )

  return Array.from({ length: longitud }, (_, indice) => {
    const registroActual = actual[indice]
    const registroAnterior = anterior[indice]

    return {
      dia: indice + 1,

      fechaActual: registroActual?.fecha ?? null,

      fechaAnterior: registroAnterior?.fecha ?? null,

      actual: convertirNumero(
        registroActual?.[indicador],
      ),

      anterior: convertirNumero(
        registroAnterior?.[indicador],
      ),
    }
  })
}

export function tieneDatosEvolucion(datos) {
  if (!Array.isArray(datos)) {
    return false
  }

  return datos.some(
    (item) =>
      Number.isFinite(item?.actual) ||
      Number.isFinite(item?.anterior),
  )
}

export function tieneComparacion(datos) {
  if (!Array.isArray(datos)) {
    return false
  }

  return datos.some(
    (item) => Number.isFinite(item?.anterior),
  )
}

export function obtenerMejorDia(datos, indicador) {
  if (!Array.isArray(datos)) {
    return null
  }

  const registros = datos.filter(
    (item) =>
      Number.isFinite(item?.actual) &&
      item.fechaActual,
  )

  if (!registros.length) {
    return null
  }

  if (indicador === 'gastos') {
    return registros.reduce((mejor, registro) =>
      registro.actual < mejor.actual
        ? registro
        : mejor,
    )
  }

  return registros.reduce((mejor, registro) =>
    registro.actual > mejor.actual
      ? registro
      : mejor,
  )
}

export function prepararDistribucion(distribucion) {
  if (!Array.isArray(distribucion?.segmentos)) {
    return []
  }

  return distribucion.segmentos
    .map((segmento) => {
      const configuracion =
        SEGMENTOS_FINANCIEROS[segmento?.clave]

      const monto = convertirNumero(segmento?.monto)

      const porcentaje = convertirNumero(
        segmento?.porcentaje,
      )

      if (
        !configuracion ||
        monto === null ||
        monto <= 0
      ) {
        return null
      }

      return {
        clave: segmento.clave,
        nombre: configuracion.nombre,
        color: configuracion.color,
        valor: monto,
        porcentaje,
      }
    })
    .filter(Boolean)
}

export function prepararDistribucionRutas(distribucion) {
  if (!Array.isArray(distribucion?.segmentos)) {
    return []
  }

  return distribucion.segmentos
    .map((segmento) => ({
      rutaId: segmento?.rutaId,
      nombre: segmento?.nombre,
      valor: convertirNumero(segmento?.monto),
      porcentaje: convertirNumero(segmento?.porcentaje),
    }))
    .filter(
      (segmento) =>
        segmento.rutaId != null &&
        segmento.nombre &&
        segmento.valor !== null &&
        segmento.valor > 0,
    )
    .sort((a, b) => b.valor - a.valor)
    .map((segmento, indice) => ({
      ...segmento,
      color: COLORES_RUTAS[
        indice % COLORES_RUTAS.length
      ],
    }))
}

export function formatearMontoCompacto(valor) {
  const numero = convertirNumero(valor)

  if (numero === null) {
    return '—'
  }

  const absoluto = Math.abs(numero)

  const formateador = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 1,
  })

  if (absoluto >= 1_000_000_000) {
    return `$${formateador.format(
      numero / 1_000_000_000,
    )} mil M`
  }

  if (absoluto >= 1_000_000) {
    return `$${formateador.format(
      numero / 1_000_000,
    )} M`
  }

  if (absoluto >= 1_000) {
    return `$${formateador.format(
      numero / 1_000,
    )} mil`
  }

  return `$${formateador.format(numero)}`
}
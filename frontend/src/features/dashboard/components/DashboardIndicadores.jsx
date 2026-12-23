import {
  useEffect,
  useRef,
} from 'react'

import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Receipt,
  Wallet,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

import DashboardBalance from './DashboardBalance'

import DashboardSaldo from './DashboardSaldo'

// ==========================================
// CONFIGURACIÓN DE INDICADORES
// ==========================================

const INDICADORES = {
  recaudado: {
    titulo: 'Recaudado',
    icono: ArrowDownLeft,

    fondoIcono: 'bg-emerald-50',

    colorIcono: 'text-emerald-600',

    decoracion: 'bg-emerald-50/70',
  },

  interesesRecaudados: {
    titulo: 'Intereses recaudados',
    icono: Coins,

    fondoIcono: 'bg-blue-50',

    colorIcono: 'text-blue-600',

    decoracion: 'bg-blue-50/70',
  },

  gastos: {
    titulo: 'Gastos',
    icono: Receipt,

    fondoIcono: 'bg-red-50',

    colorIcono: 'text-red-600',

    decoracion: 'bg-red-50/70',
  },

}

// ==========================================
// CONVERSIÓN DE VALORES
// ==========================================

function convertirNumero(valor) {
  if (
    valor === null ||
    valor === undefined ||
    !['number', 'string'].includes(typeof valor)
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
// FORMATO DE PORCENTAJES
// ==========================================

function formatearPorcentaje(valor) {
  const numero = convertirNumero(valor)

  if (numero === null) {
    return '—'
  }

  const formato = new Intl.NumberFormat(
    'es-CO',
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  )

  return `${formato.format(numero)} %`
}

// ==========================================
// CONTADOR MONETARIO ANIMADO
// ==========================================

function MontoAnimado({
  valor,
  duracion = 850,
}) {
  const elementoRef = useRef(null)

  const valorAnteriorRef = useRef(0)

  const numero = convertirNumero(valor)

  useEffect(() => {
    const elemento = elementoRef.current

    if (!elemento) {
      return
    }

    if (numero === null) {
      elemento.textContent = '—'

      valorAnteriorRef.current = 0

      return
    }

    const reducirMovimiento =
      typeof window !== 'undefined' &&
      window.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      )?.matches

    if (
      reducirMovimiento ||
      typeof requestAnimationFrame !== 'function' ||
      duracion <= 0
    ) {
      elemento.textContent = formatMontoCaja(numero)

      valorAnteriorRef.current = numero

      return
    }

    const inicio = valorAnteriorRef.current

    const diferencia = numero - inicio

    if (diferencia === 0) {
      elemento.textContent = formatMontoCaja(numero)

      return
    }

    let frameId

    let tiempoInicial = null

    elemento.textContent = formatMontoCaja(inicio)

    function animar(tiempo) {
      if (tiempoInicial === null) {
        tiempoInicial = tiempo
      }

      const progreso = Math.min(
        (tiempo - tiempoInicial) / duracion,
        1,
      )

      const suavizado =
        1 - Math.pow(1 - progreso, 3)

      const valorActual =
        inicio + diferencia * suavizado

      valorAnteriorRef.current = valorActual

      elemento.textContent = formatMontoCaja(
        Math.round(valorActual),
      )

      if (progreso < 1) {
        frameId = requestAnimationFrame(animar)

        return
      }

      valorAnteriorRef.current = numero

      elemento.textContent = formatMontoCaja(numero)
    }

    frameId = requestAnimationFrame(animar)

    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [numero, duracion])

  return (
    <span
      ref={elementoRef}
      className="tabular-nums"
      aria-label={
        numero === null
          ? 'Valor no disponible'
          : formatMontoCaja(numero)
      }
    >
      {numero === null
        ? '—'
        : formatMontoCaja(numero)}
    </span>
  )
}

// ==========================================
// VARIACIÓN FINANCIERA
// ==========================================

function VariacionIndicador({
  variacion,
  anterior,
  principal = false,
}) {
  const valorAnterior = convertirNumero(anterior)

  const diferencia = convertirNumero(
    variacion?.diferencia,
  )

  const porcentaje = convertirNumero(
    variacion?.porcentaje,
  )

  if (
    valorAnterior === null &&
    diferencia === null &&
    porcentaje === null
  ) {
    return null
  }

  const favorable =
    variacion?.impacto === 'favorable'

  const desfavorable =
    variacion?.impacto === 'desfavorable'

  const valorVariacion =
    diferencia ?? porcentaje ?? 0

  const Icono =
    valorVariacion > 0
      ? ArrowUpRight
      : valorVariacion < 0
        ? TrendingDown
        : Minus

  let estilosVariacion = `
    bg-slate-100
    text-slate-600
  `

  if (favorable) {
    estilosVariacion = `
      bg-emerald-100
      text-emerald-800
    `
  }

  if (desfavorable) {
    estilosVariacion = `
      bg-red-100
      text-red-700
    `
  }

  const textoAnterior = principal
    ? 'text-indigo-100'
    : 'text-slate-500'

  const mostrarVariacion =
    porcentaje !== null ||
    diferencia !== null

  let textoVariacion = ''

  if (porcentaje !== null) {
    textoVariacion = `${
      porcentaje > 0 ? '+' : ''
    }${formatearPorcentaje(porcentaje)}`
  } else if (diferencia !== null) {
    textoVariacion = `${
      diferencia > 0 ? '+' : ''
    }${formatMontoCaja(diferencia)}`
  }

  return (
    <div
      className="
        flex flex-wrap items-center
        gap-x-2 gap-y-2
      "
    >
      {mostrarVariacion && (
        <span
          className={`
            inline-flex items-center
            gap-1 rounded-full
            px-2.5 py-1
            text-xs font-semibold
            tabular-nums
            ${estilosVariacion}
          `}
        >
          <Icono
            size={14}
            strokeWidth={2.5}
            aria-hidden="true"
          />

          {textoVariacion}
        </span>
      )}

      {valorAnterior !== null && (
        <span
          className={`
            text-xs
            ${textoAnterior}
          `}
        >
          Antes {formatMontoCaja(valorAnterior)}
        </span>
      )}
    </div>
  )
}

// ==========================================
// TARJETA SECUNDARIA
// ==========================================

function TarjetaIndicador({
  indicador,
  valor,
  anterior,
  variacion,
}) {
  const configuracion = INDICADORES[indicador]

  if (!configuracion) {
    return null
  }

  const Icono = configuracion.icono

  return (
    <article
      className="
        group relative flex min-w-0
        flex-col justify-between
        overflow-hidden rounded-2xl
        border border-slate-200
        bg-white p-5 shadow-sm
        transition-all duration-300
        hover:border-indigo-200
        hover:shadow-md
        motion-reduce:transition-none
        sm:p-6
      "
    >
      {/* Elemento decorativo */}

      <div
        aria-hidden="true"
        className={`
          pointer-events-none absolute
          -top-10 -right-10
          h-28 w-28 rounded-full
          transition-transform duration-500
          group-hover:scale-125
          motion-reduce:transition-none
          ${configuracion.decoracion}
        `}
      />

      {/* Encabezado */}

      <div
        className="
          relative z-10 flex
          items-center justify-between
          gap-3
        "
      >
        <h3
          className="
            text-sm font-medium
            text-slate-500
          "
        >
          {configuracion.titulo}
        </h3>

        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl
            transition-transform duration-300
            group-hover:scale-105
            motion-reduce:transition-none
            ${configuracion.fondoIcono}
            ${configuracion.colorIcono}
          `}
        >
          <Icono
            size={22}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Valor financiero */}

      <div className="relative z-10 mt-4">
        <p
          className="
            text-2xl font-bold
            tracking-tight text-slate-950
            [overflow-wrap:anywhere]
            sm:text-3xl
          "
        >
          <MontoAnimado valor={valor} />
        </p>
      </div>

      {/* Comparación */}

      <div className="relative z-10 mt-4 min-h-6">
        <VariacionIndicador
          variacion={variacion}
          anterior={anterior}
        />
      </div>
    </article>
  )
}

// ==========================================
// INFORMACIÓN DEL COBRADOR
// ==========================================

function BalanceCobrador({
  recaudado,
  variacion,
}) {
  const total = convertirNumero(recaudado)

  const diferencia = convertirNumero(
    variacion?.diferencia,
  )

  let mensaje =
    'Consulta el recaudo de tus rutas durante el período seleccionado.'

  if (total === 0) {
    mensaje =
      'Todavía no hay recaudos registrados en este período.'
  } else if (
    total !== null &&
    total > 0 &&
    diferencia !== null &&
    diferencia > 0
  ) {
    mensaje = `Recaudaste ${formatMontoCaja(
      diferencia,
    )} más que en el período anterior.`
  } else if (
    total !== null &&
    total > 0
  ) {
    mensaje = `Has recaudado ${formatMontoCaja(
      total,
    )} durante este período.`
  }

  return (
    <div
      className="
        flex items-center gap-3
        rounded-2xl border border-white/15
        bg-white/10 px-4 py-4
        backdrop-blur-sm
      "
    >
      <TrendingUp
        size={22}
        className="shrink-0 text-emerald-200"
        aria-hidden="true"
      />

      <p
        className="
          text-sm leading-5
          font-medium text-white
        "
      >
        {mensaje}
      </p>
    </div>
  )
}

// ==========================================
// TARJETA PRINCIPAL
// ==========================================

function TarjetaPrincipal({
  resumen,
  admin,
}) {
  const general = resumen.actual.general

  const anterior = resumen.anterior?.general

  const variaciones =
    resumen.variacion?.indicadores

  const indicador = admin
    ? 'resultadoOperativo'
    : 'recaudado'

  const titulo = admin
    ? 'Resultado operativo'
    : 'Recaudado'

  const subtitulo = admin
    ? 'Balance del período'
    : 'Recaudo del período'

  const valor = general[indicador]

  const valorAnterior =
    anterior?.[indicador]

  const variacion =
    variaciones?.[indicador]

  const numero = convertirNumero(valor)

  const negativo =
    numero !== null &&
    numero < 0

  const Icono = admin
    ? Wallet
    : ArrowDownLeft

  return (
    <article
      className="
        relative flex min-w-0
        flex-col justify-between gap-6
        overflow-hidden rounded-3xl
        bg-linear-to-br
        from-[#172554]
        via-[#312e81]
        to-[#4f46e5]
        p-6 text-white
        shadow-xl shadow-indigo-900/15
        sm:p-7
      "
    >
      {/* Decoración superior */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -top-24 -right-24
          h-80 w-80 rounded-full
          border-50 border-white/5
        "
      />

      {/* Decoración inferior */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -bottom-28 -left-20
          h-64 w-64 rounded-full
          bg-indigo-300/10 blur-3xl
        "
      />

      {/* Encabezado */}

      <div
        className="
          relative z-10 flex
          items-center justify-between
          gap-3
        "
      >
        <div
          className="
            flex min-w-0
            items-center gap-3
          "
        >
          <div
            className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-2xl
              border border-white/20
              bg-white/15
              backdrop-blur-sm
            "
          >
            <Icono
              size={25}
              aria-hidden="true"
            />
          </div>

          <div>
            <p
              className="
                text-xs font-medium
                text-indigo-100
              "
            >
              {subtitulo}
            </p>

            <h3
              className="
                mt-0.5 text-base
                font-semibold text-white
              "
            >
              {titulo}
            </h3>
          </div>
        </div>

        <Sparkles
          size={24}
          className="shrink-0 text-indigo-200"
          aria-hidden="true"
        />
      </div>

      {/* Monto principal */}

      <div className="relative z-10">
        <p
          className={`
            text-3xl font-bold
            tracking-tight
            [overflow-wrap:anywhere]
            sm:text-4xl
            xl:text-[2.75rem]
            ${
              negativo
                ? 'text-red-200'
                : 'text-white'
            }
          `}
        >
          <MontoAnimado
            valor={valor}
            duracion={1000}
          />
        </p>

        {/* Variación financiera */}

        <div className="mt-4">
          <VariacionIndicador
            variacion={variacion}
            anterior={valorAnterior}
            principal
          />
        </div>
      </div>

      {/* Balance financiero inteligente */}

      <div className="relative z-10">
        {admin ? (
          <DashboardBalance
            resumen={resumen}
            admin={admin}
          />
        ) : (
          <BalanceCobrador
            recaudado={general.recaudado}
            variacion={
              resumen.variacion?.distintaDuracion
                ? null
                : variacion
            }
          />
        )}
      </div>
    </article>
  )
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export function DashboardIndicadores({
  resumen,
  cartera,
  admin = false,
}) {
  const general = resumen?.actual?.general

  if (!general) {
    return null
  }

  const anterior =
    resumen.anterior?.general

  const variaciones =
    resumen.variacion?.indicadores

  const indicadoresSecundarios = admin
    ? [
        'recaudado',
        'interesesRecaudados',
        'gastos',
      ]
    : [
        'gastos',
      ]

  return (
    <section
      aria-label="Indicadores financieros"
      className={`
        grid min-w-0 grid-cols-1
        gap-5
        ${
          admin
            ? 'xl:grid-cols-[1.15fr_2fr]'
            : 'lg:grid-cols-2'
        }
      `}
    >
      {/* Tarjeta principal */}

      <TarjetaPrincipal
        resumen={resumen}
        admin={admin}
      />

      {/* Indicadores secundarios */}

      <div
        className={`
          grid min-w-0
          grid-cols-1 gap-5
          ${
            admin
              ? 'sm:grid-cols-2'
              : 'grid-cols-1'
          }
        `}
      >
        {indicadoresSecundarios.map(
          (indicador) => (
            <TarjetaIndicador
              key={indicador}
              indicador={indicador}
              valor={general[indicador]}
              anterior={anterior?.[indicador]}
              variacion={variaciones?.[indicador]}
            />
          ),
        )}

        {/* Cartera pendiente */}

        {admin && (
          <DashboardSaldo
            cartera={cartera}
            admin={admin}
          />
        )}
      </div>
    </section>
  )
}

export default DashboardIndicadores

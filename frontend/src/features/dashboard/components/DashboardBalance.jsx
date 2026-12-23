import {
  CircleAlert,
  Trophy,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Target,
  Rocket,
  Info,
  Minus,
} from 'lucide-react'

import {
  obtenerMensajeBalance,
  obtenerProgresoBalance,
  formatearPorcentajeBalance,
} from '../utils/dashboardBalance'

const ESTILOS_MENSAJES = {
  recuperacion: {
    icono: Trophy,
    color: 'text-amber-300',
    fondo: 'bg-amber-300/10',
    borde: 'border-amber-200/25',
  },

  crecimiento: {
    icono: Rocket,
    color: 'text-emerald-300',
    fondo: 'bg-emerald-300/10',
    borde: 'border-emerald-200/20',
  },

  positivo: {
    icono: Sparkles,
    color: 'text-emerald-300',
    fondo: 'bg-emerald-300/10',
    borde: 'border-emerald-200/20',
  },

  mejora: {
    icono: TrendingUp,
    color: 'text-emerald-300',
    fondo: 'bg-emerald-300/10',
    borde: 'border-emerald-200/20',
  },

  disminucion: {
    icono: TrendingDown,
    color: 'text-amber-300',
    fondo: 'bg-amber-300/10',
    borde: 'border-amber-200/20',
  },

  negativo: {
    icono: CircleAlert,
    color: 'text-red-200',
    fondo: 'bg-red-300/10',
    borde: 'border-red-200/20',
  },

  equilibrio: {
    icono: Target,
    color: 'text-sky-200',
    fondo: 'bg-sky-300/10',
    borde: 'border-sky-200/20',
  },

  estable: {
    icono: Minus,
    color: 'text-indigo-100',
    fondo: 'bg-white/10',
    borde: 'border-white/15',
  },

  neutral: {
    icono: Info,
    color: 'text-indigo-100',
    fondo: 'bg-white/10',
    borde: 'border-white/15',
  },
}

const ESTILOS_PROGRESO = {
  positivo: {
    barra: `
      bg-linear-to-r
      from-emerald-400 to-teal-200
    `,
    porcentaje: 'text-emerald-200',
  },

  cobertura: {
    barra: `
      bg-linear-to-r
      from-amber-400 to-amber-200
    `,
    porcentaje: 'text-amber-200',
  },

  equilibrio: {
    barra: `
      bg-linear-to-r
      from-sky-400 to-cyan-200
    `,
    porcentaje: 'text-sky-200',
  },
}

function MensajeBalance({ mensaje }) {
  const estilo =
    ESTILOS_MENSAJES[mensaje.tipo] ??
    ESTILOS_MENSAJES.neutral

  const Icono = estilo.icono

  return (
    <div
      className={`
        flex items-center gap-3
        rounded-2xl border
        px-4 py-4
        backdrop-blur-sm
        transition-colors duration-300
        motion-reduce:transition-none
        ${estilo.fondo}
        ${estilo.borde}
      `}
    >
      <div
        className={`
          flex shrink-0 items-center
          justify-center
          ${estilo.color}
        `}
      >
        <Icono
          size={22}
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>

      <p
        className="
          text-sm leading-5
          font-medium text-white
        "
      >
        {mensaje.texto}
      </p>
    </div>
  )
}

function ProgresoBalance({ progreso }) {
  if (
    !progreso ||
    !Number.isFinite(progreso.porcentaje)
  ) {
    return null
  }

  const estilo =
    ESTILOS_PROGRESO[progreso.tipo] ??
    ESTILOS_PROGRESO.positivo

  const porcentaje = progreso.porcentaje

  return (
    <div className="space-y-2.5">
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-2
        "
      >
        <span
          className="
            text-xs font-medium
            text-indigo-100
          "
        >
          {progreso.etiqueta}
        </span>

        <span
          className={`
            text-sm font-bold
            tabular-nums
            ${estilo.porcentaje}
          `}
        >
          {formatearPorcentajeBalance(porcentaje)}
        </span>
      </div>

      <div
        role="meter"
        aria-label={progreso.etiqueta}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
        aria-valuetext={
          formatearPorcentajeBalance(porcentaje)
        }
        className="
          relative h-2.5 w-full
          overflow-hidden rounded-full
          bg-white/20
        "
      >
        <div
          className={`
            h-full rounded-full
            transition-[width]
            duration-1000 ease-out
            motion-reduce:transition-none
            ${estilo.barra}
          `}
          style={{
            width: `${porcentaje}%`,
          }}
        />
      </div>
    </div>
  )
}

export default function DashboardBalance({
  resumen,
  admin = false,
}) {
  if (!admin || !resumen?.actual?.general) {
    return null
  }

  const mensaje = obtenerMensajeBalance(resumen)

  const progreso = obtenerProgresoBalance(
    resumen.actual.general,
  )

  return (
    <div className="space-y-5">
      <MensajeBalance mensaje={mensaje} />

      <ProgresoBalance progreso={progreso} />
    </div>
  )
}
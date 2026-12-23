import {
  ChartPie,
  Wallet,
  Sparkles,
  Trophy,
  Route,
  Info,
  TriangleAlert,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

import {
  obtenerDistribucionRecaudo,
  obtenerDistribucionIntereses,
  obtenerDistribucionRutas,
} from '../utils/dashboardDistribucion'

import {
  esRutaIndividual,
  obtenerDistribucionCobertura,
} from '../utils/dashboardCobertura'

import DashboardDona from './DashboardDona'

// ==========================================
// ESTILOS DE MENSAJES
// ==========================================

const ESTILOS_MENSAJES = {
  positivo: {
    icono: Sparkles,

    clases: `
      border-emerald-100
      bg-emerald-50
      text-emerald-800
    `,
  },

  destacado: {
    icono: Trophy,

    clases: `
      border-amber-100
      bg-amber-50
      text-amber-800
    `,
  },

  advertencia: {
    icono: TriangleAlert,

    clases: `
      border-red-100
      bg-red-50
      text-red-700
    `,
  },

  informativo: {
    icono: Info,

    clases: `
      border-blue-100
      bg-blue-50
      text-blue-700
    `,
  },

  neutral: {
    icono: Info,

    clases: `
      border-slate-200
      bg-slate-50
      text-slate-600
    `,
  },
}

// ==========================================
// MENSAJE FINANCIERO
// ==========================================

function MensajeDistribucion({ mensaje }) {
  if (!mensaje) {
    return null
  }

  const configuracion =
    ESTILOS_MENSAJES[mensaje.tipo] ??
    ESTILOS_MENSAJES.neutral

  const Icono = configuracion.icono

  return (
    <div
      className={`
        flex items-start gap-2.5
        rounded-xl border
        px-3.5 py-3
        ${configuracion.clases}
      `}
    >
      <Icono
        size={18}
        aria-hidden="true"
        className="mt-0.5 shrink-0"
      />

      <p className="text-sm leading-5 font-medium">
        {mensaje.texto}
      </p>
    </div>
  )
}

// ==========================================
// TARJETA DE DISTRIBUCIÓN
// ==========================================

function TarjetaDistribucion({
  titulo,
  descripcion,
  icono: Icono,
  estilosIcono,
  etiquetaTotal,
  datos,
  retraso = 0,
  children,
}) {
  return (
    <div
      className="
        group flex min-w-0 flex-col
        rounded-2xl border border-slate-200
        bg-white p-4 shadow-sm
        transition-all duration-300
        hover:border-indigo-200
        hover:shadow-md
        motion-reduce:transition-none
        sm:p-5
      "
    >
      {/* Encabezado */}

      <div className="flex items-start gap-3">
        <div
          className={`
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            transition-transform duration-300
            group-hover:scale-105
            motion-reduce:transition-none
            ${estilosIcono}
          `}
        >
          <Icono
            size={21}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900">
            {titulo}
          </h3>

          <p
            className="
              mt-0.5 text-sm
              leading-5 text-slate-500
            "
          >
            {descripcion}
          </p>
        </div>
      </div>

      {/* Total financiero */}

      <div
        className="
          mt-4 rounded-xl
          border border-slate-100
          bg-slate-50 px-4 py-3
        "
      >
        <p
          className="
            text-xs font-medium
            text-slate-500
          "
        >
          {etiquetaTotal}
        </p>

        <p
          className="
            mt-1 text-xl font-bold
            tracking-tight tabular-nums
            text-slate-900
            [overflow-wrap:anywhere]
          "
        >
          {datos.total === null
            ? '—'
            : formatMontoCaja(datos.total)}
        </p>
      </div>

      {/* Gráfica circular */}

      <div className="my-4">
        <DashboardDona
          key={JSON.stringify(datos.segmentos)}
          titulo={titulo}
          segmentos={datos.segmentos}
          porcentajeCentral={datos.porcentajeCentral}
          etiquetaCentral={datos.etiquetaCentral}
          retraso={retraso}
        />
      </div>

      {/* Información complementaria */}

      <div className="mt-auto space-y-3">
        {children}

        <MensajeDistribucion
          mensaje={datos.mensaje}
        />
      </div>
    </div>
  )
}

// ==========================================
// RESUMEN DE PÉRDIDAS
// ==========================================

function ResumenPerdidas({
  perdidas,
  resultado,
}) {
  if (
    !Number.isFinite(perdidas) ||
    perdidas === 0
  ) {
    return null
  }

  return (
    <div
      className="
        space-y-2 rounded-xl
        border border-red-100
        bg-red-50/70 p-3
      "
    >
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-2
        "
      >
        <span
          className="
            text-xs font-medium
            text-red-700
          "
        >
          Pérdidas de otras rutas
        </span>

        <span
          className="
            text-xs font-semibold
            tabular-nums text-red-700
          "
        >
          {formatMontoCaja(
            Math.abs(perdidas),
          )}
        </span>
      </div>

      {Number.isFinite(resultado) && (
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-2
            border-t border-red-100 pt-2
          "
        >
          <span className="text-xs text-slate-600">
            Resultado operativo
          </span>

          <span
            className={`
              text-xs font-semibold
              tabular-nums
              ${resultado < 0
                ? 'text-red-700'
                : 'text-slate-800'
              }
            `}
          >
            {formatMontoCaja(resultado)}
          </span>
        </div>
      )}
    </div>
  )
}

// ==========================================
// INFORMACIÓN DE GASTOS
// ==========================================

function ResumenGastos({ gastos }) {
  if (!Number.isFinite(gastos)) {
    return null
  }

  return (
    <div
      className="
        flex flex-wrap items-center
        justify-between gap-2
        rounded-xl bg-slate-50
        px-3 py-2.5
      "
    >
      <span className="text-xs text-slate-500">
        Gastos totales
      </span>

      <span
        className="
          text-sm font-semibold
          tabular-nums text-slate-800
        "
      >
        {formatMontoCaja(gastos)}
      </span>
    </div>
  )
}

// ==========================================
// TARJETA DE PARTICIPACIÓN POR RUTAS
// ==========================================

function ParticipacionRutas({ distribucion }) {
  const rutas = obtenerDistribucionRutas(
    distribucion,
  )

  return (
    <TarjetaDistribucion
      titulo="Participación por rutas"
      descripcion="Contribución a los resultados positivos."
      icono={Route}
      estilosIcono="bg-blue-50 text-blue-700"
      etiquetaTotal="Suma de resultados positivos"
      datos={rutas}
      retraso={240}
    >
      <ResumenPerdidas
        perdidas={rutas.perdidasRutas}
        resultado={rutas.resultadoOperativo}
      />
    </TarjetaDistribucion>
  )
}

// ==========================================
// TARJETA DE COBERTURA DE GASTOS
// ==========================================

function CoberturaGastos({ distribucion }) {
  const cobertura =
    obtenerDistribucionCobertura(
      distribucion,
    )

  return (
    <TarjetaDistribucion
      titulo="Cobertura de gastos"
      descripcion="Gastos cubiertos con los intereses recaudados."
      icono={ShieldCheck}
      estilosIcono="bg-blue-50 text-blue-700"
      etiquetaTotal="Gastos registrados"
      datos={cobertura}
      retraso={240}
    />
  )
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function DashboardDistribucion({
  distribucion,
  admin = false,
  rutaId = '',
}) {
  if (!admin || !distribucion) {
    return null
  }

  const rutaIndividual = esRutaIndividual(
    rutaId,
  )

  const recaudo = obtenerDistribucionRecaudo(
    distribucion.recaudo,
  )

  const intereses = obtenerDistribucionIntereses(
    distribucion.intereses,
  )

  return (
    <section
      aria-label="Distribución financiera"
      className="min-w-0 space-y-4"
    >
      {/* Encabezado general */}

      <div className="flex items-center gap-3">
        <div
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl bg-indigo-100
            text-indigo-700
          "
        >
          <ChartPie
            size={23}
            aria-hidden="true"
          />
        </div>

        <div>
          <h2
            className="
              text-lg font-semibold
              text-slate-900
            "
          >
            Distribución financiera
          </h2>

          <p
            className="
              mt-0.5 text-sm
              text-slate-500
            "
          >
            {rutaIndividual
              ? 'Descubre cómo se distribuyen los resultados de esta ruta.'
              : 'Descubre cómo se distribuyen los resultados de tu negocio.'}
          </p>
        </div>
      </div>

      {/* Tarjetas financieras */}

      <div
        className="
          grid min-w-0 grid-cols-1
          gap-4 md:grid-cols-2
          xl:grid-cols-3
        "
      >
        {/* Distribución del recaudo */}

        <TarjetaDistribucion
          titulo="Distribución del recaudo"
          descripcion="Capital recuperado e intereses."
          icono={Wallet}
          estilosIcono="bg-indigo-50 text-indigo-700"
          etiquetaTotal="Total recaudado"
          datos={recaudo}
          retraso={0}
        />

        {/* Aprovechamiento de intereses */}

        <TarjetaDistribucion
          titulo="Aprovechamiento de intereses"
          descripcion="Resultado después de cubrir gastos."
          icono={TrendingUp}
          estilosIcono="bg-emerald-50 text-emerald-700"
          etiquetaTotal="Intereses recaudados"
          datos={intereses}
          retraso={120}
        >
          <ResumenGastos
            gastos={intereses.gastosTotales}
          />
        </TarjetaDistribucion>

        {/* Distribución adaptativa */}

        {rutaIndividual ? (
          <CoberturaGastos
            distribucion={distribucion.intereses}
          />
        ) : (
          <ParticipacionRutas
            distribucion={distribucion}
          />
        )}
      </div>
    </section>
  )
}
import {
  Route,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

// ==========================================
// FORMATO DE PORCENTAJES
// ==========================================

const formato = new Intl.NumberFormat(
  'es-CO',
  {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  },
)

// ==========================================
// CONVERSIÓN DE VALORES
// ==========================================

function numero(valor) {
  if (
    typeof valor !== 'number' &&
    (
      typeof valor !== 'string' ||
      !valor.trim()
    )
  ) {
    return null
  }

  return Number.isFinite(Number(valor))
    ? Number(valor)
    : null
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function DashboardRendimientoRuta({
  rendimiento,
  rutaId,
  admin = false,
}) {
  // ========================================
  // VALIDACIÓN DE ACCESO
  // ========================================

  if (
    !admin ||
    !/^[1-9]\d*$/.test(String(rutaId)) ||
    !Array.isArray(rendimiento?.rutas)
  ) {
    return null
  }

  // ========================================
  // IDENTIFICAR LA RUTA SELECCIONADA
  // ========================================

  const ruta = rendimiento.rutas.find(
    (item) =>
      String(item.rutaId) === String(rutaId),
  )

  if (!ruta?.actual) {
    return null
  }

  // ========================================
  // INFORMACIÓN FINANCIERA
  // ========================================

  const {
    actual,
    variacion,
  } = ruta

  const capital = numero(
    actual.capitalPromedio,
  )

  const tasa = numero(
    actual.rendimientoPorcentaje,
  )

  const resultado = numero(
    actual.resultadoOperativo,
  )

  // ========================================
  // VERIFICAR ACTIVIDAD
  // ========================================

  const inactiva =
    rendimiento.sinActividad?.some(
      (id) =>
        String(id) === String(rutaId),
    )

  // ========================================
  // VARIACIÓN DEL RENDIMIENTO
  // ========================================

  const puntos =
    inactiva ||
    tasa === null ||
    variacion?.distintaDuracion
      ? null
      : numero(
          variacion?.rendimientoPuntosPorcentuales,
        )

  // ========================================
  // ESTADO FINANCIERO
  // ========================================

  const [estado, color] = inactiva
    ? [
        'Sin actividad',
        'bg-slate-100 text-slate-700',
      ]
    : resultado === null
      ? [
          'Sin resultado disponible',
          'bg-slate-100 text-slate-700',
        ]
      : resultado < 0
        ? [
            'En pérdida',
            'bg-red-50 text-red-700',
          ]
        : resultado > 0
          ? [
              'En ganancia',
              'bg-emerald-50 text-emerald-800',
            ]
          : [
              'En equilibrio',
              'bg-slate-100 text-slate-700',
            ]

  // ========================================
  // INTERFAZ
  // ========================================

  return (
    <section
      aria-label="Rendimiento de la ruta"
      className="
        min-w-0 rounded-2xl
        border border-slate-200
        bg-white p-4 shadow-sm
        sm:p-5
      "
    >
      {/* Encabezado */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div
          className="
            flex min-w-0
            items-center gap-3
          "
        >
          <Route
            size={22}
            aria-hidden="true"
            className="
              shrink-0 text-indigo-700
            "
          />

          <div className="min-w-0">
            <h2
              className="
                text-lg font-semibold
                text-slate-900
              "
            >
              Rendimiento de la ruta
            </h2>

            <p
              className="
                text-sm text-slate-600
                [overflow-wrap:anywhere]
              "
            >
              {ruta.nombre}
            </p>
          </div>
        </div>

        {/* Estado financiero */}

        <span
          className={`
            rounded-full px-3 py-1
            text-xs font-semibold
            ${color}
          `}
        >
          {estado}
        </span>
      </div>

      {/* Indicadores financieros */}

      <dl
        className="
          mt-4 grid gap-3
          text-sm text-slate-600
          sm:grid-cols-3
          [&_dd]:mt-1
          [&_dd]:text-xl
          [&_dd]:font-bold
          [&_dd]:tabular-nums
          [&_dd]:[overflow-wrap:anywhere]
        "
      >
        {/* Capital promedio */}

        <div
          className="
            min-w-0 rounded-xl
            bg-slate-50 p-3
          "
        >
          <dt>
            Capital promedio
          </dt>

          <dd className="text-slate-900">
            {capital === null
              ? '—'
              : formatMontoCaja(capital)}
          </dd>
        </div>

        {/* Rendimiento financiero */}

        <div
          className="
            min-w-0 rounded-xl
            bg-indigo-50 p-3
          "
        >
          <dt>
            Rendimiento del período
          </dt>

          <dd
            className={
              tasa < 0
                ? 'text-red-700'
                : 'text-indigo-700'
            }
          >
            {tasa === null
              ? '—'
              : formato.format(tasa) + ' %'}
          </dd>

          {tasa === null && (
            <p>
              {capital === 0
                ? 'Sin capital promedio'
                : 'Sin dato disponible'}
            </p>
          )}
        </div>

        {/* Resultado operativo */}

        <div
          className="
            min-w-0 rounded-xl
            bg-slate-50 p-3
          "
        >
          <dt>
            Resultado operativo
          </dt>

          <dd
            className={
              resultado < 0
                ? 'text-red-700'
                : 'text-slate-900'
            }
          >
            {resultado === null
              ? '—'
              : formatMontoCaja(resultado)}
          </dd>
        </div>
      </dl>

      {/* Comparación de rendimiento */}

      {puntos !== null && (
        <p
          className="
            mt-3 text-sm
            text-slate-700
          "
        >
          {puntos === 0
            ? 'El rendimiento se mantuvo frente al período comparado.'
            : `El rendimiento ${
                puntos > 0 ? 'subió' : 'bajó'
              } ${
                formato.format(Math.abs(puntos))
              } puntos porcentuales frente al período comparado.`}
        </p>
      )}
    </section>
  )
}
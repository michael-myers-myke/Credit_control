import {
  ChartBar,
  Medal,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

// ==========================================
// COLORES DEL PODIO
// ==========================================

const podio = [
  'bg-amber-100 text-amber-800',

  'bg-slate-200 text-slate-700',

  'bg-orange-100 text-orange-800',
]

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
// ESTADO FINANCIERO DE LA RUTA
// ==========================================

function EstadoRuta({
  valor,
  variacion,
}) {
  const diferencia =
    variacion?.distintaDuracion
      ? null
      : numero(
          variacion?.indicadores
            ?.resultadoOperativo
            ?.diferencia,
        )

  const [texto, estilo] =
    valor < 0
      ? [
          'En pérdida',
          'bg-red-50 text-red-700',
        ]
      : valor === 0
        ? [
            'En equilibrio',
            'bg-slate-100 text-slate-700',
          ]
        : diferencia < 0
          ? [
              'Ganancia en descenso',
              'bg-amber-50 text-amber-800',
            ]
          : [
              'En ganancia',
              'bg-emerald-50 text-emerald-800',
            ]

  return (
    <span
      className={`
        rounded-full px-2 py-1
        text-xs font-semibold
        ${estilo}
      `}
    >
      {texto}
    </span>
  )
}

// ==========================================
// VARIACIÓN FINANCIERA
// ==========================================

function Cambio({ variacion }) {
  const dato =
    variacion?.indicadores?.resultadoOperativo

  const cambio = numero(
    dato?.diferencia,
  )

  if (
    variacion?.distintaDuracion ||
    cambio === null
  ) {
    return null
  }

  const porcentaje = numero(
    dato.porcentaje,
  )

  const texto =
    dato.estado === 'comparable' &&
    porcentaje !== null
      ? porcentaje.toLocaleString(
          'es-CO',
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          },
        ) + ' %'
      : formatMontoCaja(cambio)

  const color = cambio > 0
    ? 'text-emerald-700'
    : cambio < 0
      ? 'text-red-700'
      : 'text-slate-500'

  return (
    <span
      className={`
        text-xs font-medium
        ${color}
      `}
    >
      {cambio === 0
        ? 'Sin cambio'
        : `Variación ${cambio > 0 ? '+' : ''}${texto}`}
    </span>
  )
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function DashboardClasificacion({
  rendimiento,
  admin = false,
  rutaId = '',
}) {
  const {
    rutas,
    clasificacion,
  } = rendimiento ?? {}

  // ========================================
  // VALIDACIÓN DE PERMISOS
  // ========================================

  if (
    !admin ||
    rutaId !== '' ||
    !Array.isArray(rutas) ||
    rutas.length < 2 ||
    !Array.isArray(clasificacion)
  ) {
    return null
  }

  // ========================================
  // RELACIONAR RUTAS Y POSICIONES
  // ========================================

  const porId = new Map(
    rutas.map((ruta) => [
      String(ruta.rutaId),
      ruta,
    ]),
  )

  const filas = clasificacion.flatMap(
    ({ rutaId, puesto }) => {
      const ruta = porId.get(
        String(rutaId),
      )

      const valor = numero(
        ruta?.actual?.resultadoOperativo,
      )

      if (!ruta || valor === null) {
        return []
      }

      return [
        {
          ruta,
          puesto,
          valor,
        },
      ]
    },
  )

  // ========================================
  // RUTAS SIN ACTIVIDAD
  // ========================================

  const ids = Array.isArray(
    rendimiento.sinActividad,
  )
    ? rendimiento.sinActividad
    : []

  const activas = new Set(
    filas.map(
      (fila) => String(fila.ruta.rutaId),
    ),
  )

  const inactivas = [
    ...new Set(ids.map(String)),
  ]
    .filter(
      (id) =>
        porId.has(id) &&
        !activas.has(id),
    )
    .map(
      (id) => porId.get(id),
    )

  // Ocultar únicamente cuando no exista
  // información disponible para presentar

  if (!filas.length && !inactivas.length) {
    return null
  }

  // ========================================
  // ESCALA DE RESULTADOS
  // ========================================

  const valores = filas.map(
    (fila) => fila.valor,
  )

  const minimo = Math.min(
    0,
    ...valores,
  )

  const rango =
    Math.max(0, ...valores) - minimo || 1

  const cero = -minimo / rango * 100

  // ========================================
  // INTERFAZ
  // ========================================

  return (
    <section
      aria-label="Clasificación de rutas"
      className="
        relative min-w-0
        rounded-2xl border border-slate-200
        bg-white p-4 shadow-sm
        sm:p-5
      "
    >
      {/* Encabezado */}

      <div
        className="
          flex items-center gap-3
        "
      >
        <ChartBar
          className="
            shrink-0 text-indigo-700
          "
          aria-hidden="true"
        />

        <div>
          <h2
            className="
              text-lg font-semibold
              text-slate-900
            "
          >
            Clasificación de rutas
          </h2>

          <p
            className="
              text-sm text-slate-500
            "
          >
            Resultado operativo de las rutas con actividad
          </p>
        </div>
      </div>

      {/* Clasificación principal */}

      <ol
        className="
          mt-4 min-w-0
          divide-y divide-slate-100
        "
      >
        {filas.map(
          ({
            ruta,
            puesto,
            valor,
          }) => {
            const medalla =
              valor > 0 && podio[puesto - 1]

            const ancho =
              Math.abs(valor) / rango * 100

            const negativo = valor < 0

            return (
              <li
                key={ruta.rutaId}
                className="
                  relative flex min-w-0
                  items-center gap-3 py-3
                "
              >
                {/* Posición */}

                <span
                  className={`
                    flex h-11 w-11 shrink-0
                    items-center justify-center
                    rounded-xl font-bold
                    ${
                      medalla ||
                      'bg-slate-50 text-slate-600'
                    }
                  `}
                >
                  {medalla && (
                    <Medal
                      size={16}
                      aria-hidden="true"
                    />
                  )}

                  <span className="sr-only">
                    Puesto{' '}
                  </span>

                  {puesto}
                </span>

                {/* Información financiera */}

                <div className="min-w-0 flex-1">
                  <div
                    className="
                      flex flex-wrap
                      items-center
                      justify-between gap-2
                    "
                  >
                    <h3
                      className="
                        font-semibold
                        text-slate-900
                        [overflow-wrap:anywhere]
                      "
                    >
                      {ruta.nombre}
                    </h3>

                    <strong
                      className={
                        negativo
                          ? 'text-red-700'
                          : 'text-slate-900'
                      }
                    >
                      {formatMontoCaja(valor)}
                    </strong>
                  </div>

                  {/* Barra proporcional */}

                  <div
                    aria-hidden="true"
                    className="
                      relative my-2 h-2
                      rounded-full bg-slate-100
                    "
                  >
                    <div
                      className={`
                        absolute h-full
                        rounded-full
                        motion-safe:transition-transform
                        motion-safe:duration-700
                        motion-safe:starting:scale-x-0
                        ${
                          negativo
                            ? 'origin-right bg-red-500'
                            : 'origin-left bg-indigo-600'
                        }
                      `}
                      style={{
                        left: `${
                          negativo
                            ? cero - ancho
                            : cero
                        }%`,

                        width: `${ancho}%`,
                      }}
                    />

                    {/* Punto de equilibrio */}

                    <span
                      className="
                        absolute -top-1
                        h-4 w-px
                        bg-slate-500
                      "
                      style={{
                        left: `min(${cero}%, 100% - 1px)`,
                      }}
                    />
                  </div>

                  {/* Estado y variación */}

                  <div
                    className="
                      flex flex-wrap
                      items-center gap-2
                    "
                  >
                    <EstadoRuta
                      valor={valor}
                      variacion={ruta.variacion}
                    />

                    <Cambio
                      variacion={ruta.variacion}
                    />
                  </div>
                </div>
              </li>
            )
          },
        )}
      </ol>

      {/* Rutas sin actividad */}

      {inactivas.length > 0 && (
        <details
          className="
            rounded-xl bg-slate-50
            p-3 text-sm text-slate-700
          "
        >
          <summary
            className="
              cursor-pointer font-medium
            "
          >
            {inactivas.length}{' '}
            {inactivas.length === 1
              ? 'ruta'
              : 'rutas'}{' '}
            sin actividad en el período
          </summary>

          <ul
            className="
              mt-2 grid gap-2
              sm:grid-cols-2
            "
          >
            {inactivas.map((ruta) => (
              <li
                key={ruta.rutaId}
                className="
                  [overflow-wrap:anywhere]
                "
              >
                {ruta.nombre}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
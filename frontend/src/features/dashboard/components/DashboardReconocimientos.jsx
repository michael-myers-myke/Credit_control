import {
  Trophy,
  Rocket,
  Gem,
  PiggyBank,
  TrendingUp,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

// ==========================================
// CONFIGURACIÓN DE RECONOCIMIENTOS
// ==========================================

const categorias = [
  [
    'mayorGanancia',
    'Mayor ganancia',
    Trophy,
    'bg-amber-100 text-amber-800',
  ],

  [
    'mayorCrecimiento',
    'Mayor aumento del resultado',
    Rocket,
    'bg-emerald-100 text-emerald-800',
  ],

  [
    'mejorRendimiento',
    'Mejor rendimiento',
    Gem,
    'bg-indigo-100 text-indigo-800',
  ],

  [
    'mayorReduccionGastos',
    'Mayor reducción de gastos',
    PiggyBank,
    'bg-blue-100 text-blue-800',
  ],

  [
    'mejorRecuperacion',
    'Mayor mejora al pasar a ganancias',
    TrendingUp,
    'bg-teal-100 text-teal-800',
  ],
]

// ==========================================
// PREPARAR TARJETAS
// ==========================================

function prepararTarjetas({
  rutas,
  destacados,
}) {
  const nombres = new Map(
    rutas.map((ruta) => [
      String(ruta.rutaId),
      ruta.nombre,
    ]),
  )

  return categorias.flatMap(
    ([clave, titulo, Icono, estilo]) => {
      const dato = destacados[clave]

      if (!Array.isArray(dato?.rutaIds)) {
        return []
      }

      const valor = Number(dato.valor)

      const ids = [
        ...new Set(
          dato.rutaIds.map(String),
        ),
      ]

      if (
        !Number.isFinite(valor) ||
        valor <= 0 ||
        !ids.length
      ) {
        return []
      }

      // Verificar que todas las rutas
      // correspondan a la respuesta recibida

      if (
        ids.some(
          (id) => !nombres.get(id),
        )
      ) {
        return []
      }

      // El rendimiento se presenta en porcentaje.
      // Los demás indicadores utilizan pesos.

      const importe =
        clave === 'mejorRendimiento'
          ? valor.toLocaleString('es-CO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) + ' %'
          : formatMontoCaja(dato.valor)

      return [
        {
          clave,
          titulo,
          Icono,
          estilo,
          importe,
          ids,
          nombres,
        },
      ]
    },
  )
}

// ==========================================
// TARJETA DE RECONOCIMIENTO
// ==========================================

function Tarjeta({ dato }) {
  const {
    titulo,
    Icono,
    estilo,
    importe,
    ids,
    nombres,
  } = dato

  return (
    <div
      className="
        relative min-w-0
        overflow-hidden rounded-2xl
        border border-slate-200
        bg-white p-5 shadow-sm
      "
    >
      {/* Icono decorativo */}

      <Icono
        aria-hidden="true"
        size={108}
        className="
          absolute -right-5 -bottom-5
          rotate-12 text-slate-100
        "
      />

      {/* Contenido */}

      <div className="relative space-y-3">
        {/* Encabezado */}

        <div
          className="
            flex items-center gap-3
          "
        >
          <span
            className={`
              rounded-xl p-2.5
              ${estilo}
            `}
          >
            <Icono
              aria-hidden="true"
              size={21}
            />
          </span>

          <h3
            className="
              text-sm font-semibold
              text-slate-700
            "
          >
            {titulo}
          </h3>
        </div>

        {/* Valor financiero */}

        <p
          className="
            text-2xl font-bold
            tracking-tight text-slate-950
            tabular-nums
            [overflow-wrap:anywhere]
          "
        >
          {importe}
        </p>

        {/* Ruta ganadora o empate */}


        {dato.clave === 'mejorRendimiento' && (
          <p className="text-xs text-slate-600">
            Resultado operativo sobre capital promedio del período
          </p>
        )}

        {ids.length === 1 ? (
          <p
            className="
              break-words text-sm
              font-medium text-indigo-700
            "
          >
            {nombres.get(ids[0])}
          </p>
        ) : (
          <details
            className="
              text-sm text-indigo-700
            "
          >
            <summary
              className="
                cursor-pointer
                font-medium
              "
            >
              {ids.length} rutas empatadas
            </summary>

            <ul
              className="
                mt-2 space-y-1
                break-words
              "
            >
              {ids.map((id) => (
                <li key={id}>
                  {nombres.get(id)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function DashboardReconocimientos({
  rendimiento,
  admin = false,
  rutaId = '',
}) {
  // Validación de permisos y filtros

  if (
    !admin ||
    rutaId !== '' ||
    !rendimiento?.destacados
  ) {
    return null
  }

  // Se necesitan al menos dos rutas
  // para presentar reconocimientos comparativos

  if (
    !Array.isArray(rendimiento.rutas) ||
    rendimiento.rutas.length < 2
  ) {
    return null
  }

  const tarjetas = prepararTarjetas(
    rendimiento,
  )

  if (!tarjetas.length) {
    return null
  }

  return (
    <section
      aria-label="Reconocimientos del período"
      className="space-y-4"
    >
      {/* Encabezado general */}

      <div
        className="
          flex items-center gap-3
        "
      >
        <span
          className="
            rounded-xl bg-indigo-100
            p-3 text-indigo-700
          "
        >
          <Trophy
            size={22}
            aria-hidden="true"
          />
        </span>

        <div>
          <h2
            className="
              text-lg font-semibold
              text-slate-900
            "
          >
            Reconocimientos del período
          </h2>

          <p className="text-sm text-slate-500">
            {tarjetas.some(t => t.ids.length > 1)
              ? 'En caso de empate, la cifra corresponde a cada ruta.'
              : 'Rutas destacadas en el período seleccionado.'}
          </p>
        </div>
      </div>

      {/* Reconocimientos principales */}

      <div
        className="
          grid gap-4
          sm:grid-cols-2
          xl:grid-cols-3
        "
      >
        {tarjetas.slice(0, 3).map((dato) => (
          <Tarjeta
            key={dato.clave}
            dato={dato}
          />
        ))}
      </div>

      {/* Reconocimientos adicionales */}

      {tarjetas.length > 3 && (
        <details>
          <summary
            className="
              cursor-pointer text-sm
              font-semibold text-indigo-700
            "
          >
            Más reconocimientos ({tarjetas.length - 3})
          </summary>

          <div
            className="
              mt-3 grid gap-4
              sm:grid-cols-2
            "
          >
            {tarjetas.slice(3).map((dato) => (
              <Tarjeta
                key={dato.clave}
                dato={dato}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
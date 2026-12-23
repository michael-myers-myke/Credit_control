import { Activity } from 'lucide-react'
import {
  formatFechaCaja,
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'


// ==========================================
// Rangos de antigüedad de la mora
// ==========================================

const tramos = [
  ['1_7', '1 a 7 días'],
  ['8_15', '8 a 15 días'],
  ['16_30', '16 a 30 días'],
  ['mas_30', 'Más de 30 días'],
]


// ==========================================
// Cálculo de intereses pendientes
// ==========================================

function intereses(saldo, capital) {
  const valido = x =>
    /^\d+(\.\d{1,2})?$/.test(String(x))

  if (!valido(saldo) || !valido(capital)) {
    return null
  }

  function centavos(x) {
    const [entero, decimal = ''] = String(x).split('.')

    return BigInt(entero + decimal.padEnd(2, '0'))
  }

  const total = centavos(saldo) - centavos(capital)

  if (total < 0n) {
    return null
  }

  return (
    String(total / 100n) +
    '.' +
    String(total % 100n).padStart(2, '0')
  )
}


// ==========================================
// Componente principal
// ==========================================

export default function DashboardSaludCartera({
  cartera,
  admin,
}) {
  const actual = cartera?.actual
  const r = actual?.general

  if (!r) return null

  const {
    creditosActivos: activos,
    creditosAlDia: dia,
    creditosEnMora: mora,
    rangos,
  } = r

  const valido = n =>
    Number.isSafeInteger(n) && n >= 0

  const completo =
    [activos, dia, mora].every(valido) &&
    dia + mora === activos

  const detalle =
    tramos.every(([k]) => valido(rangos?.[k])) &&
    tramos.reduce(
      (s, [k]) => s + rangos[k],
      0,
    ) === mora

  const montos = admin === true
    ? [
        [
          'Capital pendiente',
          r.capitalPendiente,
        ],
        [
          'Intereses pendientes',
          intereses(
            r.saldoPendiente,
            r.capitalPendiente,
          ),
        ],
        [
          'Monto vencido',
          r.montoVencido,
        ],
      ]
    : []

  return (
    <section
      className="
        min-w-0 space-y-4
        rounded-2xl border border-slate-200
        bg-white p-4 shadow-sm sm:p-6
      "
    >

      {/* Encabezado */}

      <header
        className="
          flex flex-wrap items-center
          justify-between gap-2
        "
      >
        <h2
          className="
            flex items-center gap-2
            text-lg font-semibold text-slate-900
          "
        >
          <Activity
            aria-hidden="true"
            className="text-indigo-600"
          />

          Salud de cartera
        </h2>

        <span className="text-sm text-slate-500">
          Corte al {formatFechaCaja(actual.corte)}
        </span>
      </header>


      {/* Estado de los créditos */}

      {!completo ? (

        <p>
          Conteo de créditos no disponible.
        </p>

      ) : activos === 0 ? (

        <p>
          Sin créditos activos al corte.
        </p>

      ) : (

        <>

          {/* Indicadores operativos */}

          <div
            className="
              flex flex-wrap justify-between
              gap-3 text-sm font-medium
            "
          >
            <span>
              Créditos activos · {activos}
            </span>

            <span className="text-emerald-700">
              Al día · {dia}
            </span>

            <span className="text-rose-700">
              En mora · {mora}
            </span>
          </div>


          {/* Distribución visual */}

          <div
            aria-hidden="true"
            className="
              h-2.5 overflow-hidden
              rounded-full bg-rose-500
            "
          >
            <div
              className="h-full bg-emerald-500"
              style={{
                width: (dia / activos) * 100 + '%',
              }}
            />
          </div>


          {/* Mensaje de morosidad */}

          <p className="text-sm text-slate-600">
            {mora === 0
              ? 'Todos los créditos están al día.'
              : 'Morosidad por créditos · ' +
                (mora / activos).toLocaleString(
                  'es-CO',
                  {
                    style: 'percent',
                    minimumFractionDigits: 2,
                  },
                )}
          </p>


          {/* Antigüedad de la mora */}

          {mora > 0 && detalle && (
            <details>

              <summary
                className="
                  cursor-pointer text-sm
                  font-medium text-indigo-700
                "
              >
                Ver antigüedad de la mora
              </summary>

              <dl
                className="
                  mt-3 grid grid-cols-2
                  gap-2 sm:grid-cols-4
                "
              >
                {tramos.map(([k, titulo]) => (

                  <div
                    key={k}
                    className="
                      rounded-xl bg-slate-50 p-3
                    "
                  >
                    <dt
                      className="
                        text-sm text-slate-600
                      "
                    >
                      {titulo}
                    </dt>

                    <dd className="font-semibold">
                      {rangos[k]}
                    </dd>
                  </div>

                ))}
              </dl>
            </details>
          )}

        </>
      )}


      {/* Información financiera del administrador */}

      {montos.length > 0 && (

        <div
          className="
            border-t border-slate-100 pt-4
          "
        >
          <dl
            className="
              grid gap-3 md:grid-cols-3
            "
          >
            {montos.map(([titulo, valor]) => (

              <div
                key={titulo}
                className="
                  min-w-0 rounded-xl
                  bg-indigo-50/60 p-3
                "
              >
                <dt
                  className="
                    text-sm text-slate-600
                  "
                >
                  {titulo}
                </dt>

                <dd
                  className="
                    text-lg font-semibold
                    tabular-nums text-indigo-950
                    [overflow-wrap:anywhere]
                  "
                >
                  {formatMontoCaja(valor)}
                </dd>
              </div>

            ))}
          </dl>

          <p className="mt-2 text-xs text-slate-600">
            El monto vencido ya está incluido en la cartera pendiente.
          </p>
        </div>

      )}

    </section>
  )
}
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from 'lucide-react'

import {
  formatMontoCaja,
  formatFechaCaja,
} from '../../caja/utils/cajaFormatters'

function FilaPeriodo({
  titulo,
  fecha,
  monto,
  color,
  anterior = false,
}) {
  if (!Number.isFinite(monto)) {
    return null
  }

  return (
    <div className="flex items-center justify-between gap-5">
      <div className="flex items-center gap-2">
        {anterior ? (
          <span
            className="w-3 border-t-2 border-dashed"
            style={{ borderColor: color }}
          />
        ) : (
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: color }}
          />
        )}

        <div>
          <p className="text-xs text-slate-500">
            {titulo}
          </p>

          <p className="mt-0.5 text-xs font-medium text-slate-700">
            {fecha ? formatFechaCaja(fecha) : '—'}
          </p>
        </div>
      </div>

      <span className="text-sm font-semibold tabular-nums text-slate-900">
        {formatMontoCaja(monto)}
      </span>
    </div>
  )
}

function DiferenciaPeriodos({
  actual,
  anterior,
  indicador,
}) {
  if (
    !Number.isFinite(actual) ||
    !Number.isFinite(anterior)
  ) {
    return null
  }

  const diferencia = Math.round(
    (actual - anterior) * 100,
  ) / 100

  const sinCambio = diferencia === 0

  const favorable = indicador === 'gastos'
    ? diferencia < 0
    : diferencia > 0

  const Icono = sinCambio
    ? Minus
    : diferencia > 0
      ? ArrowUpRight
      : ArrowDownRight

  const estilos = sinCambio
    ? 'bg-slate-100 text-slate-600'
    : favorable
      ? 'bg-emerald-50 text-emerald-700'
      : 'bg-red-50 text-red-700'

  return (
    <div
      className={`
        mt-3 flex items-center justify-between
        gap-3 rounded-lg px-3 py-2
        ${estilos}
      `}
    >
      <span className="flex items-center gap-1 text-xs font-medium">
        <Icono size={15} />
        Diferencia
      </span>

      <span className="text-xs font-semibold tabular-nums">
        {diferencia > 0 ? '+' : ''}
        {formatMontoCaja(diferencia)}
      </span>
    </div>
  )
}

export default function DashboardEvolucionTooltip({
  active,
  payload,
  indicador,
  color,
  nombre,
}) {
  if (!active || !payload?.length) {
    return null
  }

  const registro = payload[0]?.payload

  if (!registro) {
    return null
  }

  return (
    <div
      className="
        w-64 max-w-[75vw]
        rounded-2xl border border-slate-200
        bg-white/95 p-4
        shadow-xl shadow-slate-900/10
        backdrop-blur-md
      "
    >
      <div className="mb-3 border-b border-slate-100 pb-3">
        <p className="text-sm font-semibold text-slate-900">
          {nombre}
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Día {registro.dia} del periodo
        </p>
      </div>

      <div className="space-y-3">
        <FilaPeriodo
          titulo="Periodo actual"
          fecha={registro.fechaActual}
          monto={registro.actual}
          color={color}
        />

        <FilaPeriodo
          titulo="Periodo anterior"
          fecha={registro.fechaAnterior}
          monto={registro.anterior}
          color="#94a3b8"
          anterior
        />
      </div>

      <DiferenciaPeriodos
        actual={registro.actual}
        anterior={registro.anterior}
        indicador={indicador}
      />
    </div>
  )
}
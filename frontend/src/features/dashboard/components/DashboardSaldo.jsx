import {
  WalletCards,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

// ==========================================
// CARTERA PENDIENTE
// ==========================================

export default function DashboardSaldo({
  cartera,
  admin = false,
}) {
  // Restricción de acceso

  if (!admin) {
    return null
  }

  // Saldo actual de todos los créditos
  // pendientes a la fecha de corte

  const saldo =
    cartera?.actual?.general?.saldoPendiente

  // Saldo correspondiente al corte anterior

  const anterior =
    cartera?.anterior?.general?.saldoPendiente

  return (
    <article
      className="
        relative min-w-0 overflow-hidden
        rounded-2xl border border-slate-200
        bg-white p-5 shadow-sm
        sm:p-6
      "
    >
      {/* Encabezado */}

      <div
        className="
          flex items-center
          justify-between gap-3
        "
      >
        <h3
          className="
            text-sm font-medium
            text-slate-500
          "
        >
          Cartera pendiente
        </h3>

        <span
          className="
            rounded-xl bg-indigo-50
            p-3 text-indigo-600
          "
        >
          <WalletCards
            size={22}
            aria-hidden="true"
          />
        </span>
      </div>

      {/* Total pendiente por cobrar */}

      <p
        className="
          mt-4 text-2xl font-bold
          tabular-nums text-slate-950
          [overflow-wrap:anywhere]
          sm:text-3xl
        "
      >
        {saldo == null
          ? '—'
          : formatMontoCaja(saldo)}
      </p>

      {/* Comparación con el período anterior */}

      <p
        className="
          mt-4 text-xs
          text-slate-500
        "
      >
        {saldo == null
          ? 'Saldo no disponible'
          : anterior == null
            ? 'Incluye capital e intereses pendientes'
            : `Antes ${formatMontoCaja(anterior)}`}
      </p>
    </article>
  )
}
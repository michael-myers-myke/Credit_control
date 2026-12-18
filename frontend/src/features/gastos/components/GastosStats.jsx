import { Wallet, Receipt, Route } from 'lucide-react'
import { Card } from '../../../components/ui'
import { aCentavos } from '../utils/gastoConfig'
import { formatCentavos } from '../utils/gastoFormatters'

export const GastosStats = ({ gastos = [], disponible = true }) => {
    const vigentes = gastos.filter(g => g.estado === 'vigente')
    const total = vigentes.reduce((suma, g) => {
        const monto = aCentavos(g.monto)
        return suma === null || monto === null ? null : suma + monto
    }, 0n)
    const stats = [
        { title: 'Total vigente', value: formatCentavos(total), icon: Wallet },
        { title: 'Gastos vigentes', value: vigentes.length, icon: Receipt },
        { title: 'Rutas con gastos', value: new Set(vigentes.map(g => g.ruta_id)).size, icon: Route }
    ]
    return (
        <section aria-label="Indicadores del historial autorizado" className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {stats.map(({ title, value, icon: Icon }) => (
                <Card key={title} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-sm text-muted">{title}</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums break-words">{disponible ? value : '—'}</p>
                    </div>
                    <span className="size-10 shrink-0 flex items-center justify-center rounded-control bg-primary/10 text-primary">
                        <Icon size={20} aria-hidden="true" />
                    </span>
                </Card>
            ))}
        </section>
    )
}

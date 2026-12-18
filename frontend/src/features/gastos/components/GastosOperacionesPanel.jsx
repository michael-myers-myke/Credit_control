import { useState } from 'react'
import { ChevronDown, ChevronUp, ShieldCheck, RefreshCw } from 'lucide-react'
import { Badge, Button, DataTable } from '../../../components/ui'
import { ErrorState } from '../../../components/common/ErrorState'
import { useRevisionGastos } from '../hooks/useGastos'
import { formatMonto, formatFecha, formatFechaHora } from '../utils/gastoFormatters'
import { gastoError, mensajeRechazo } from '../utils/gastoErrors'
import { GASTOS_REGISTRO_QA_MODE } from '../utils/gastoConfig'
import { GastoDescarteModal } from './GastoDescarteModal'

export const GastosOperacionesPanel = ({ administradorId, sessionId }) => {
    const [open, setOpen] = useState(false)
    const [descarte, setDescarte] = useState(null)
    const query = useRevisionGastos({ usuarioId: administradorId, sessionId, enabled: open })
    const rows = query.isSuccess ? query.data : []
    const columns = [
        { key: 'usuario', header: 'Usuario', render: o => <><p>{o.usuario}</p><p className="text-xs text-muted">ID {o.usuario_id}</p></> },
        { key: 'descripcion', header: 'Operación', render: o => <div className="min-w-40"><p>{o.descripcion}</p><p className="text-xs text-muted">{o.ruta} · {o.categoria}</p><p className="text-xs break-all select-all">{o.idempotency_key}</p></div> },
        { key: 'monto', header: 'Monto', render: o => formatMonto(o.monto) },
        { key: 'fecha_operacion', header: 'Fecha', render: o => <><p>{formatFecha(o.fecha_operacion)}</p><p className="text-xs text-muted">{formatFechaHora(o.creado_en)}</p></> },
        { key: 'estado', header: 'Estado', render: o => <><Badge variant={o.estado === 'rechazada' ? 'danger' : 'warning'}>{o.estado}</Badge>{o.codigo_rechazo && <p className="mt-1 text-xs text-muted">{mensajeRechazo(o.codigo_rechazo)}</p>}</> },
        { key: 'accion', header: 'Acción', render: o => GASTOS_REGISTRO_QA_MODE && ['pendiente', 'rechazada'].includes(o.estado) ?
            <Button variant="secondary" onClick={() => setDescarte({ seleccionada: o })}>Descartar</Button> : '—' }
    ]
    return <section className="rounded-card border border-border bg-surface shadow-card overflow-hidden">
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
            className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-medium">
            <span className="flex items-center gap-2"><ShieldCheck className="text-warning" size={19} /> Revisión administrativa de operaciones</span>
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {open && <div className="space-y-3 border-t border-border p-4">
            <p className="text-xs text-muted">El servidor devuelve hasta 100 operaciones pendientes o rechazadas, empezando por las más antiguas.</p>
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw size={16} /> Actualizar</Button>
                {GASTOS_REGISTRO_QA_MODE && <Button variant="secondary" onClick={() => setDescarte({ seleccionada: null })}>Descarte manual</Button>}
            </div>
            {query.isError ? <ErrorState description={gastoError(query.error)} onRetry={() => void query.refetch()} isRetrying={query.isFetching} /> :
                <DataTable columns={columns} data={rows} density="compact" isLoading={query.isPending}
                    emptyTitle="No hay operaciones para revisar" emptyDescription="Las operaciones pendientes o rechazadas aparecerán aquí." />}
        </div>}
        {descarte && <GastoDescarteModal administradorId={administradorId} seleccionada={descarte.seleccionada} onClose={() => setDescarte(null)} />}
    </section>
}

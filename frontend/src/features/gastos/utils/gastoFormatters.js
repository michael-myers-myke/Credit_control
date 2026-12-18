import { aCentavos } from './gastoConfig'
export const formatCentavos = centavos => {
    if (typeof centavos !== 'bigint') return '—'
    const entero = new Intl.NumberFormat('es-CO').format(centavos / 100n)
    const decimal = centavos % 100n
    return '$' + entero + (decimal ? ',' + String(decimal).padStart(2, '0') : '')
}
export const formatMonto = monto => formatCentavos(aCentavos(monto))
export const formatFecha = fecha => {
    if (!fecha) return '—'
    const [y, m, d] = fecha.split('-')
    return d && m && y ? `${d}/${m}/${y}` : fecha
}
export const formatFechaHora = fecha => {
    const d = new Date(fecha)
    return fecha && Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short'
    }).format(d) : '—'
}

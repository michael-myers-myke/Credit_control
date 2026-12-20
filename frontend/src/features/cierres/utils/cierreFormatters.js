import {

    formatMontoCaja,

    formatFechaCaja

} from '../../caja/utils/cajaFormatters'


// ==========================================
// FORMATEADOR DE MONEDA
// ==========================================

export const formatMontoCierre = formatMontoCaja


// ==========================================
// FORMATEADOR DE FECHA OPERATIVA
// ==========================================

export const formatFechaCierre = formatFechaCaja


// ==========================================
// FORMATEADOR DE FECHA Y HORA
// ==========================================

const formatoFechaHora = new Intl.DateTimeFormat(
    'es-CO',
    {
        timeZone: 'America/Bogota',

        day: '2-digit',

        month: '2-digit',

        year: 'numeric',

        hour: '2-digit',

        minute: '2-digit',

        hour12: true
    }
)


export const formatFechaHoraCierre = valor => {

    if (!valor) return '—'

    const fecha = new Date(valor)

    if (Number.isNaN(fecha.getTime())) {

        return '—'

    }

    return formatoFechaHora.format(fecha)

}
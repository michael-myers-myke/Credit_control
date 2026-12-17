const currencyFormatter = new Intl.NumberFormat(
    'es-CO',
    {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }
)


const dateTimeFormatter = new Intl.DateTimeFormat(
    'es-CO',
    {
        timeZone: 'America/Bogota',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }
)


export const formatMonto = monto => {

    if (monto == null || monto === '') {
        return 'No disponible'
    }

    const value = Number(monto)

    return Number.isFinite(value)
        ? currencyFormatter.format(value)
        : 'No disponible'

}


export const formatFecha = fecha => {

    if (!fecha) return 'No disponible'

    const partes = /^(\d{4})-(\d{2})-(\d{2})$/
        .exec(fecha)

    if (!partes) return 'No disponible'

    const [, year, month, day] = partes

    return `${day}/${month}/${year}`

}


export const formatFechaPago = fecha => {

    if (!fecha) return 'No disponible'

    const value = new Date(fecha)

    return Number.isNaN(value.getTime())
        ? 'No disponible'
        : dateTimeFormatter.format(value)

}


export const formatMetodoPago = metodo => {

    const labels = {

        efectivo: 'Efectivo',

        transferencia: 'Transferencia',

        otro: 'Otro'

    }

    return labels[metodo] ?? 'No disponible'

}


export const obtenerEstadoCuota = cuota => {

    return cuota.estado_consulta
        ?? cuota.estado
        ?? 'desconocido'

}


export const obtenerConfigEstadoCuota = cuota => {

    const estados = {

        pendiente: {
            label: 'Pendiente',
            variant: 'neutral'
        },

        mora: {
            label: 'En mora',
            variant: 'warning'
        },

        pagada: {
            label: 'Pagada',
            variant: 'success'
        },

        desconocido: {
            label: 'No disponible',
            variant: 'neutral'
        }

    }

    return estados[obtenerEstadoCuota(cuota)]
        ?? estados.desconocido

}
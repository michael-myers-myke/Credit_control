
const currencyFormatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
})


// Formatear moneda
export const formatMonto = monto => {

    if (
        monto === null ||
        monto === undefined ||
        monto === ''
    ) {
        return 'No disponible'
    }

    const value = Number(monto)

    return Number.isFinite(value)
        ? currencyFormatter.format(value)
        : 'No disponible'

}


// Formatear fecha sin desplazamiento de zona horaria
export const formatFecha = fecha => {

    if (!fecha) return 'No disponible'

    const partes = /^(\d{4})-(\d{2})-(\d{2})$/
        .exec(fecha)

    if (!partes) return 'No disponible'

    const [, year, month, day] = partes

    return `${day}/${month}/${year}`

}


// Formatear porcentaje
export const formatTasa = tasa => {

    if (tasa == null || tasa === '') {
        return 'No disponible'
    }

    const value = Number(tasa)

    return Number.isFinite(value)
        ? `${value.toLocaleString('es-CO')} %`
        : 'No disponible'

}


// Formatear periodicidad
export const formatPeriodicidad = periodicidad => {

    const labels = {
        diaria: 'Diaria',
        semanal: 'Semanal',
        quincenal: 'Quincenal',
        mensual: 'Mensual'
    }

    return labels[periodicidad] ?? 'No disponible'

}


// Obtener estado para la interfaz
export const obtenerEstadoCredito = credito => {

    return credito.estado_consulta
        ?? credito.estado
        ?? 'desconocido'

}


// Configuración visual de estados
export const ESTADOS_CREDITO = {

    activo: {
        label: 'Activo',
        variant: 'success'
    },

    mora: {
        label: 'En mora',
        variant: 'warning'
    },

    pagado: {
        label: 'Pagado',
        variant: 'info'
    },

    cancelado: {
        label: 'Cancelado',
        variant: 'neutral'
    },

    desconocido: {
        label: 'No disponible',
        variant: 'neutral'
    }

}


export const obtenerConfigEstado = credito => {

    const estado = obtenerEstadoCredito(credito)

    return ESTADOS_CREDITO[estado]
        ?? ESTADOS_CREDITO.desconocido

}

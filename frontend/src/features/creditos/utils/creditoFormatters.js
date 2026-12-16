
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



// Configuración visual de los estados de las cuotas
export const ESTADOS_CUOTA = {

    pendiente: {
        label: 'Pendiente',
        variant: 'neutral'
    },

    pagada: {
        label: 'Pagada',
        variant: 'success'
    },

    mora: {
        label: 'En mora',
        variant: 'warning'
    },

    no_exigible: {
        label: 'No exigible',
        variant: 'neutral'
    },

    desconocido: {
        label: 'No disponible',
        variant: 'neutral'
    }

}


export const obtenerConfigEstadoCuota = cuota => {

    const estado =
        cuota.estado_consulta ??
        cuota.estado ??
        'desconocido'

    return ESTADOS_CUOTA[estado]
        ?? ESTADOS_CUOTA.desconocido

}


// Formatear fechas de auditoría
export const formatFechaHora = fecha => {

    if (!fecha) return 'No disponible'

    const date = new Date(fecha)

    if (!Number.isFinite(date.getTime())) {

        return 'No disponible'

    }

    return new Intl.DateTimeFormat('es-CO', {

        dateStyle: 'short',

        timeStyle: 'short',

        timeZone: 'America/Bogota'

    }).format(date)

}


// Progreso visual basado en importes del servidor
export const calcularProgresoCredito = credito => {

    if (credito.estado === 'cancelado') {

        return null

    }

    if (
        credito.total_credito == null ||
        credito.total_pagado == null ||
        credito.total_credito === '' ||
        credito.total_pagado === ''
    ) {

        return null

    }

    const total = Number(credito.total_credito)

    const pagado = Number(credito.total_pagado)

    if (
        !Number.isFinite(total) ||
        !Number.isFinite(pagado) ||
        total <= 0 ||
        pagado < 0
    ) {

        return null

    }

    return Math.min(
        100,
        Math.max(
            0,
            Math.floor((pagado / total) * 100)
        )
    )

}


// Etiqueta del tipo de anulación
export const formatTipoCancelacion = tipo => {

    const labels = {

        error_registro: 'Error de registro',

        devolucion_completa: 'Devolución completa'

    }

    return labels[tipo] ?? 'No disponible'

}

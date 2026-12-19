const formatoMoneda = new Intl.NumberFormat('es-CO', {

    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2

})


export const formatMontoCaja = monto => {

    if (
        monto == null ||
        !/^-?\d+(\.\d{1,2})?$/.test(String(monto))
    ) {
        return '—'
    }

    return formatoMoneda.format(String(monto))

}


export const formatFechaCaja = fecha => {

    if (!fecha) return '—'

    const [year, month, day] = fecha.split('-')

    if (!year || !month || !day) {
        return '—'
    }

    return `${day}/${month}/${year}`

}
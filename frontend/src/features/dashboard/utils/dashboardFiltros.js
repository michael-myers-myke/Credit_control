export const periodosDashboard = [
    'hoy',
    'ayer',
    'semana',
    'semana_anterior',
    'ultimos_30_dias',
    'mes',
    'mes_anterior',
    'trimestre',
    'trimestre_anterior',
    'anio',
    'anio_anterior',
    'personalizado'
]


export const comparacionesDashboard = [
    'anterior',
    'anio_anterior',
    'ninguna'
]


// ==========================================
// FECHA ACTUAL EN COLOMBIA
// ==========================================

export function hoyDashboard() {

    return new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'America/Bogota'
        }
    ).format(new Date())
}


// ==========================================
// VALIDACIÓN DE FECHAS
// ==========================================

function fechaValida(fecha) {

    if (
        typeof fecha !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return false
    }

    const ms = Date.parse(fecha)

    return (
        Number.isFinite(ms) &&
        new Date(ms)
            .toISOString()
            .slice(0, 10) === fecha
    )
}


// ==========================================
// CONSTRUCCIÓN DE PARÁMETROS
// ==========================================

export function parametrosDashboard({

    periodo = 'mes',

    comparar = 'anterior',

    rutaId = null,

    desde,

    hasta

} = {}) {


    // Validar período y comparación.

    if (
        !periodosDashboard.includes(periodo) ||
        !comparacionesDashboard.includes(comparar)
    ) {

        throw new Error(
            'Período o comparación inválidos.'
        )
    }


    const params = {
        periodo,
        comparar
    }


    // Validar la ruta seleccionada.

    if (
        rutaId !== null &&
        rutaId !== ''
    ) {

        if (
            !['number', 'string'].includes(
                typeof rutaId
            ) ||

            !/^[1-9]\d*$/.test(
                String(rutaId)
            ) ||

            Number(rutaId) > 2147483647
        ) {

            throw new Error(
                'Selecciona una ruta válida.'
            )
        }


        params.ruta_id = Number(rutaId)
    }


    // Validar períodos personalizados.

    if (periodo === 'personalizado') {

        if (
            !fechaValida(desde) ||
            !fechaValida(hasta) ||
            desde > hasta ||
            hasta > hoyDashboard()
        ) {

            throw new Error(
                'Revisa las fechas del período.'
            )
        }


        // Evolución admite hasta 366 días,
        // incluyendo ambas fechas.

        if (
            Date.parse(hasta) -
            Date.parse(desde)
            >= 366 * 86400000
        ) {

            throw new Error(
                'Selecciona hasta 366 días para la gráfica diaria.'
            )
        }


        Object.assign(
            params,
            {
                desde,
                hasta
            }
        )
    }


    return params
}
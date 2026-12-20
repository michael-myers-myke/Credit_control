// ==========================================
// ESTADOS DE CIERRE
// ==========================================

export const ESTADOS_CIERRE = {

    ABIERTO: 'abierto',

    CERRADO: 'cerrado',

    REABIERTO: 'reabierto'

}


// ==========================================
// CONFIGURACIÓN VISUAL
// ==========================================

export const CIERRE_ESTADO_CONFIG = {

    abierto: {

        label: 'Abierto',

        title: 'Jornada abierta',

        description:
            'Esta jornada todavía no tiene un cierre registrado.',

        color: 'text-success',

        background: 'bg-success/10',

        border: 'border-success/20'

    },

    cerrado: {

        label: 'Cerrado',

        title: 'Jornada cerrada',

        description:
            'Esta jornada cuenta con un cierre vigente.',

        color: 'text-primary',

        background: 'bg-primary/10',

        border: 'border-primary/20'

    },

    reabierto: {

        label: 'Reabierto',

        title: 'Jornada reabierta',

        description:
            'El cierre anterior fue reabierto y la jornada está pendiente de un nuevo cierre.',

        color: 'text-warning',

        background: 'bg-warning/10',

        border: 'border-warning/20'

    }

}


// ==========================================
// CONFIGURACIÓN DE PAGINACIÓN
// ==========================================

export const CIERRES_PAGE_SIZE = 10


// ==========================================
// OBTENER ESTADO DE UN REGISTRO
// ==========================================

export const obtenerEstadoCierre = cierre => {

    if (!cierre) {

        return ESTADOS_CIERRE.ABIERTO

    }

    return cierre.reabierto_en != null

        ? ESTADOS_CIERRE.REABIERTO

        : ESTADOS_CIERRE.CERRADO

}


// ==========================================
// OBTENER CIERRE VIGENTE
// ==========================================

export const obtenerCierreVigente = (
    cierres = []
) => {

    return cierres.find(

        cierre => cierre.reabierto_en === null

    ) ?? null

}


// ==========================================
// OBTENER ESTADO DE LA JORNADA
// ==========================================

export const obtenerEstadoJornada = (
    cierres = []
) => {

    const vigente = obtenerCierreVigente(cierres)

    if (vigente) {

        return ESTADOS_CIERRE.CERRADO

    }

    if (cierres.length > 0) {

        return ESTADOS_CIERRE.REABIERTO

    }

    return ESTADOS_CIERRE.ABIERTO

}
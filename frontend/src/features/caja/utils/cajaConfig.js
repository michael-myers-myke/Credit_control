export const TIPOS_MOVIMIENTO = {

    base_inicial: {
        label: 'Base inicial',
        color: 'text-primary',
        signo: '+'
    },

    aporte: {
        label: 'Aporte',
        color: 'text-success',
        signo: '+'
    },

    retiro: {
        label: 'Retiro',
        color: 'text-danger',
        signo: '-'
    },

    devolucion: {
        label: 'Devolución',
        color: 'text-success',
        signo: '+'
    }

}


export const TIPOS_MOVIMIENTO_MANUAL = [

    {
        value: 'base_inicial',
        label: 'Base inicial'
    },

    {
        value: 'aporte',
        label: 'Aporte'
    },

    {
        value: 'retiro',
        label: 'Retiro'
    }

]


export const obtenerFechaColombia = () => {

    return new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'America/Bogota'
    }).format(new Date())

}

const calendarioCorto = [

    {
        numero_cuota: 1,
        fecha_vencimiento: '2026-12-08',
        valor: '55000.00'
    },

    {
        numero_cuota: 2,
        fecha_vencimiento: '2026-12-15',
        valor: '55000.00'
    }

]


const calendarioLargo = Array.from(

    { length: 12 },

    (_, index) => ({

        numero_cuota: index + 1,

        fecha_vencimiento: null,

        valor: null

    })

)


export const creditoPreviewFixtures = {

    corto: {

        monto: '100000.00',

        intereses: '10000.00',

        total_credito: '110000.00',

        valor_cuota: '55000.00',

        cuotas: calendarioCorto

    },

    largo: {

        monto: null,

        intereses: null,

        total_credito: null,

        valor_cuota: null,

        cuotas: calendarioLargo

    },

    vacio: {

        monto: null,

        intereses: null,

        total_credito: null,

        valor_cuota: null,

        cuotas: []

    }

}

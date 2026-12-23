const {
    aCentavos,
    aTexto
} = require('./dinero');


// ==========================================
// VALIDACIÓN DE IMPORTES MONETARIOS
// ==========================================

function importe(valor) {

    // PostgreSQL devuelve los valores NUMERIC
    // como texto decimal.

    if (typeof valor !== 'string') {

        throw new TypeError(
            'Se esperaba texto decimal'
        );

    }


    const n = aCentavos(valor);


    if (n < 0n) {

        throw new RangeError(
            'Importe negativo'
        );

    }


    return n;

}


// ==========================================
// DISTRIBUCIÓN DEL RECAUDO
// CAPITAL PRIMERO
// ==========================================

function distribuirRecaudo({

    capital,

    totalCredito,

    pagadoAntes,

    pagadoPeriodo

}) {


    // Convertir los importes a centavos.

    const principal = importe(capital);

    const total = importe(totalCredito);

    const previo = importe(pagadoAntes);

    const cobrado = importe(pagadoPeriodo);


    // Validar consistencia financiera.

    if (

        principal === 0n ||

        total < principal ||

        previo + cobrado > total

    ) {

        throw new RangeError(
            'Los importes del crédito no cuadran'
        );

    }


    // Capital pendiente antes de iniciar
    // el periodo seleccionado.

    const pendiente =

        principal > previo

            ? principal - previo

            : 0n;


    // Determinar cuánto del recaudo corresponde
    // a recuperación de capital.

    const recuperado =

        cobrado < pendiente

            ? cobrado

            : pendiente;


    // El excedente corresponde a intereses.

    return {

        capitalRecuperado: aTexto(
            recuperado
        ),

        interesesRecaudados: aTexto(
            cobrado - recuperado
        ),

        capitalPendiente: aTexto(
            pendiente - recuperado
        )

    };

}


// ==========================================
// RESUMEN FINANCIERO DE UNA RUTA
// ==========================================

function resumirRuta(

    creditos,

    gastosVigentes

) {


    // Los gastos deben estar consolidados
    // para la ruta y periodo seleccionados.

    const gastos = importe(gastosVigentes);


    let capital = 0n;

    let intereses = 0n;


    // Evitar contabilizar dos veces
    // un mismo crédito.

    const ids = new Set();


    for (const credito of creditos) {


        const id = String(credito.creditoId);


        if (

            !/^[1-9][0-9]*$/.test(id) ||

            ids.has(id)

        ) {

            throw new Error(
                'Crédito inválido o repetido'
            );

        }


        ids.add(id);


        // Distribuir los pagos de cada crédito
        // de manera independiente.

        const fila = distribuirRecaudo(
            credito
        );


        capital += aCentavos(
            fila.capitalRecuperado
        );


        intereses += aCentavos(
            fila.interesesRecaudados
        );

    }


    // Consolidar el resultado financiero.

    return {

        recaudado: aTexto(
            capital + intereses
        ),

        capitalRecuperado: aTexto(
            capital
        ),

        interesesRecaudados: aTexto(
            intereses
        ),

        gastos: aTexto(
            gastos
        ),

        resultadoOperativo: aTexto(
            intereses - gastos
        )

    };

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    distribuirRecaudo,

    resumirRuta

};
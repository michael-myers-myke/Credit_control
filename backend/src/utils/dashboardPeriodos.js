const {

    esFechaValida,

    hoyColombia

} = require('./fechas');


// ==========================================
// CONSTANTES
// ==========================================

const DIA = 86400000;


// ==========================================
// SUMAR O RESTAR DÍAS
// ==========================================

const sumar = (fecha, dias) =>

    new Date(

        Date.parse(fecha) + dias * DIA

    )

        .toISOString()

        .slice(0, 10);


// ==========================================
// DESPLAZAR UNA FECHA ENTRE MESES
// ==========================================

function moverMes(fecha, meses) {

    const [a, m, d] = fecha

        .split('-')

        .map(Number);


    // Obtener el último día del mes destino.

    const ultimo = new Date(

        Date.UTC(a, m + meses, 0)

    ).getUTCDate();


    // Ajustar los días que no existen
    // en el mes de destino.

    return new Date(

        Date.UTC(

            a,

            m - 1 + meses,

            Math.min(d, ultimo)

        )

    )

        .toISOString()

        .slice(0, 10);

}


// ==========================================
// CONSTRUIR UN RANGO FINANCIERO
// ==========================================

function rango(desde, hasta) {

    if (

        !esFechaValida(desde) ||

        !esFechaValida(hasta) ||

        desde > hasta

    ) {

        throw new RangeError(
            'Rango inválido'
        );

    }


    // Ambas fechas se consideran inclusivas.

    const dias =

        (

            Date.parse(hasta) -

            Date.parse(desde)

        ) / DIA + 1;


    return {

        desde,

        hasta,

        dias

    };

}


// ==========================================
// RESOLVER PERIODO DEL DASHBOARD
// ==========================================

function resolverPeriodo(

    {

        periodo = 'mes',

        desde,

        hasta,

        comparar = 'anterior'

    } = {},

    hoy = hoyColombia()

) {


    // ======================================
    // VALIDAR FECHA DE REFERENCIA
    // ======================================

    if (!esFechaValida(hoy)) {

        throw new RangeError(
            'Fecha de corte inválida'
        );

    }


    // ======================================
    // FECHAS DE REFERENCIA
    // ======================================

    const mes =

        hoy.slice(0, 7) + '-01';


    const anio =

        hoy.slice(0, 4) + '-01-01';


    const lunes = sumar(

        hoy,

        -((new Date(hoy).getUTCDay() + 6) % 7)

    );


    const trimestre = moverMes(

        mes,

        -(new Date(hoy).getUTCMonth() % 3)

    );


    // ======================================
    // VARIABLES DE CONTROL
    // ======================================

    let actual;

    let meses = 0;

    let completo = false;


    // ======================================
    // DETERMINAR PERIODO ACTUAL
    // ======================================

    switch (periodo) {


        // ----------------------------------
        // HOY
        // ----------------------------------

        case 'hoy':

            actual = rango(hoy, hoy);

            break;


        // ----------------------------------
        // AYER
        // ----------------------------------

        case 'ayer':

            actual = rango(

                sumar(hoy, -1),

                sumar(hoy, -1)

            );

            break;


        // ----------------------------------
        // SEMANA ACTUAL
        // ----------------------------------

        case 'semana':

            actual = rango(

                lunes,

                hoy

            );

            break;


        // ----------------------------------
        // SEMANA ANTERIOR
        // ----------------------------------

        case 'semana_anterior':

            actual = rango(

                sumar(lunes, -7),

                sumar(lunes, -1)

            );

            break;


        // ----------------------------------
        // ÚLTIMOS 30 DÍAS
        // ----------------------------------

        case 'ultimos_30_dias':

            actual = rango(

                sumar(hoy, -29),

                hoy

            );

            break;


        // ----------------------------------
        // MES ACTUAL
        // ----------------------------------

        case 'mes':

            meses = 1;

            actual = rango(mes, hoy);

            break;


        // ----------------------------------
        // TRIMESTRE ACTUAL
        // ----------------------------------

        case 'trimestre':

            meses = 3;

            actual = rango(trimestre, hoy);

            break;


        // ----------------------------------
        // AÑO ACTUAL
        // ----------------------------------

        case 'anio':

            meses = 12;

            actual = rango(anio, hoy);

            break;


        // ----------------------------------
        // PERIODOS COMPLETOS ANTERIORES
        // ----------------------------------

        case 'mes_anterior':

        case 'trimestre_anterior':

        case 'anio_anterior': {

            completo = true;


            meses = {

                mes_anterior: 1,

                trimestre_anterior: 3,

                anio_anterior: 12

            }[periodo];


            const inicio = moverMes(

                mes,

                -(

                    new Date(hoy).getUTCMonth() %

                    meses

                )

            );


            actual = rango(

                moverMes(inicio, -meses),

                sumar(inicio, -1)

            );


            break;

        }


        // ----------------------------------
        // RANGO PERSONALIZADO
        // ----------------------------------

        case 'personalizado':

            actual = rango(desde, hasta);


            if (hasta > hoy) {

                throw new RangeError(
                    'Fecha futura'
                );

            }

            break;


        // ----------------------------------
        // PERIODO DESCONOCIDO
        // ----------------------------------

        default:

            throw new RangeError(
                'Periodo desconocido'
            );

    }


    // ======================================
    // DETERMINAR PERIODO DE COMPARACIÓN
    // ======================================

    let comparacion = null;


    if (

        comparar === 'anio_anterior' ||

        comparar === 'anterior'

    ) {


        // Comparación interanual.

        if (comparar === 'anio_anterior') {

            meses = 12;

        }


        // ==================================
        // COMPARACIONES POR MESES CALENDARIO
        // ==================================

        if (meses) {

            const inicio = moverMes(

                actual.desde,

                -meses

            );


            const fin = completo

                ? sumar(

                    moverMes(

                        sumar(actual.hasta, 1),

                        -meses

                    ),

                    -1

                )

                : moverMes(

                    actual.hasta,

                    -meses

                );


            comparacion = rango(

                inicio,

                fin

            );


        } else {


            // ==============================
            // COMPARACIONES POR DÍAS
            // ==============================

            const salto =

                periodo === 'semana'

                    ? 7

                    : actual.dias;


            comparacion = rango(

                sumar(actual.desde, -salto),

                sumar(actual.hasta, -salto)

            );

        }


    } else if (comparar !== 'ninguna') {

        throw new RangeError(
            'Comparación desconocida'
        );

    }


    // ======================================
    // RESULTADO
    // ======================================

    return {

        actual,

        comparacion

    };

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    resolverPeriodo

};
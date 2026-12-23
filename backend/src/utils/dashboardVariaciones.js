const {

    aCentavos,

    aTexto

} = require('./dinero');


// ==========================================
// CRITERIOS DE EVALUACIÓN FINANCIERA
// ==========================================

//  1 = Un incremento es favorable.
// -1 = Una disminución es favorable.
//  0 = Indicador informativo neutral.

const criterios = Object.freeze({

    recaudado: 1,

    capitalRecuperado: 0,

    interesesRecaudados: 1,

    gastos: -1,

    resultadoOperativo: 1

});


// ==========================================
// VALIDAR Y CONVERTIR IMPORTES
// ==========================================

function leer(valor, indicador) {

    // Permitir indicadores sin información.

    if (valor == null) {

        return null;

    }


    if (typeof valor !== 'string') {

        throw new TypeError(
            'Se esperaba texto decimal'
        );

    }


    const n = aCentavos(valor);


    // El resultado operativo puede representar
    // una pérdida financiera.

    if (

        n < 0n &&

        indicador !== 'resultadoOperativo'

    ) {

        throw new RangeError(
            'Importe negativo no permitido'
        );

    }


    return n;

}


// ==========================================
// COMPARAR UN INDICADOR FINANCIERO
// ==========================================

function compararIndicador(

    indicador,

    actual,

    anterior

) {


    // ======================================
    // VALIDAR INDICADOR
    // ======================================

    if (!Object.hasOwn(criterios, indicador)) {

        throw new RangeError(
            'Indicador desconocido'
        );

    }


    // Convertir los importes a centavos.

    const a = leer(actual, indicador);

    const b = leer(anterior, indicador);


    // ======================================
    // INFORMACIÓN INSUFICIENTE
    // ======================================

    if (a === null || b === null) {

        return {

            diferencia: null,

            porcentaje: null,

            impacto: 'neutral',

            estado: 'sin_datos'

        };

    }


    // ======================================
    // DIFERENCIA MONETARIA
    // ======================================

    const delta = a - b;


    // Determinar si el indicador aumentó,
    // disminuyó o permaneció igual.

    const sentido =

        delta > 0n

            ? 1

            : delta < 0n

                ? -1

                : 0;


    // ======================================
    // EVALUAR IMPACTO FINANCIERO
    // ======================================

    const efecto =

        sentido * criterios[indicador];


    const impacto =

        efecto > 0

            ? 'favorable'

            : efecto < 0

                ? 'desfavorable'

                : 'neutral';


    // ======================================
    // VARIACIÓN PORCENTUAL
    // ======================================

    let porcentaje = null;

    let estado = 'comparable';


    // De pérdidas a ganancias.

    if (b < 0n && a > 0n) {

        estado = 'paso_a_ganancia';

    }


    // De ganancias a pérdidas.

    else if (b > 0n && a < 0n) {

        estado = 'paso_a_perdida';

    }


    // No existe una base porcentual válida.

    else if (b === 0n) {

        estado = 'base_cero';

    }


    // El periodo anterior registró pérdidas.

    else if (b < 0n) {

        estado = 'base_negativa';

    }


    // Cálculo porcentual con dos decimales.

    else {

        const magnitud =

            delta < 0n

                ? -delta

                : delta;


        // Multiplicar por 10000 para obtener
        // centésimas de punto porcentual.

        // Sumar la mitad del divisor permite
        // redondear al valor más cercano.

        const centesimas =

            (

                magnitud * 10000n +

                b / 2n

            ) / b;


        porcentaje = aTexto(

            delta < 0n

                ? -centesimas

                : centesimas

        );

    }


    // ======================================
    // RESULTADO DE LA COMPARACIÓN
    // ======================================

    return {

        diferencia: aTexto(delta),

        porcentaje,

        impacto,

        estado

    };

}


// ==========================================
// COMPARAR RESÚMENES FINANCIEROS
// ==========================================

function compararResumen(

    actual,

    anterior,

    periodos

) {


    // Respetar la configuración seleccionada
    // por el usuario.

    if (periodos.comparacion === null) {

        return null;

    }


    const indicadores = {};


    // Comparar individualmente cada indicador.

    for (const clave of Object.keys(criterios)) {

        indicadores[clave] = compararIndicador(

            clave,

            actual?.[clave],

            anterior?.[clave]

        );

    }


    // Detectar periodos con diferente cantidad
    // de días para informar al frontend.

    return {

        distintaDuracion:

            periodos.actual.dias !==

            periodos.comparacion.dias,

        indicadores

    };

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    compararIndicador,

    compararResumen

};
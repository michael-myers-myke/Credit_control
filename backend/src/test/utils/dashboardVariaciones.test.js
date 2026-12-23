const test = require('node:test');

const assert = require('node:assert/strict');


const {

    compararIndicador,

    compararResumen

} = require('../../utils/dashboardVariaciones');


const {

    resolverPeriodo

} = require('../../utils/dashboardPeriodos');


const {

    resumirRuta

} = require('../../utils/dashboardFinanzas');


// ==========================================
// ESCENARIOS DE COMPARACIÓN FINANCIERA
// ==========================================

// Estructura:
//
// indicador
// valor actual
// valor anterior
// diferencia esperada
// porcentaje esperado
// impacto esperado
// estado esperado (opcional)

const casos = [


    // Incremento de recaudos.

    [

        'recaudado',

        '125',

        '100',

        '25.00',

        '25.00',

        'favorable'

    ],


    // Disminución de gastos.

    [

        'gastos',

        '700',

        '800',

        '-100.00',

        '-12.50',

        'favorable'

    ],


    // Incremento de gastos.

    [

        'gastos',

        '120',

        '100',

        '20.00',

        '20.00',

        'desfavorable'

    ],


    // Capital recuperado neutral.

    [

        'capitalRecuperado',

        '50',

        '25',

        '25.00',

        '100.00',

        'neutral'

    ],


    // Reducción completa de intereses.

    [

        'interesesRecaudados',

        '0',

        '80',

        '-80.00',

        '-100.00',

        'desfavorable'

    ],


    // Redondeo porcentual.

    [

        'resultadoOperativo',

        '230',

        '170',

        '60.00',

        '35.29',

        'favorable'

    ],


    // Paso de pérdidas a ganancias.

    [

        'resultadoOperativo',

        '20',

        '-10',

        '30.00',

        null,

        'favorable',

        'paso_a_ganancia'

    ],


    // Paso de ganancias a pérdidas.

    [

        'resultadoOperativo',

        '-10',

        '20',

        '-30.00',

        null,

        'desfavorable',

        'paso_a_perdida'

    ],


    // Reducción de pérdidas.

    [

        'resultadoOperativo',

        '-5',

        '-10',

        '5.00',

        null,

        'favorable',

        'base_negativa'

    ],


    // Periodo anterior igual a cero.

    [

        'recaudado',

        '10',

        '0',

        '10.00',

        null,

        'favorable',

        'base_cero'

    ],


    // Ambos periodos iguales a cero.

    [

        'recaudado',

        '0',

        '0',

        '0.00',

        null,

        'neutral',

        'base_cero'

    ],


    // Información insuficiente.

    [

        'gastos',

        '10',

        null,

        null,

        null,

        'neutral',

        'sin_datos'

    ],


    // Precisión monetaria y redondeo.

    [

        'gastos',

        '199.99',

        '200',

        '-0.01',

        '-0.01',

        'favorable'

    ]

];


// ==========================================
// EJECUTAR ESCENARIOS
// ==========================================

for (const [

    clave,

    a,

    b,

    diferencia,

    porcentaje,

    impacto,

    estado = 'comparable'

] of casos) {


    test(

        [clave, b, a].join(' / '),

        () => {

            assert.deepEqual(

                compararIndicador(

                    clave,

                    a,

                    b

                ),

                {

                    diferencia,

                    porcentaje,

                    impacto,

                    estado

                }

            );

        }

    );

}


// ==========================================
// VALIDACIÓN DE ENTRADAS INCORRECTAS
// ==========================================

test('rechaza entradas inválidas', () => {


    // Indicador desconocido.

    assert.throws(

        () => compararIndicador(

            'otro',

            '1',

            '2'

        )

    );


    // Gastos negativos.

    assert.throws(

        () => compararIndicador(

            'gastos',

            '-1',

            '2'

        )

    );


    // Más de dos decimales.

    assert.throws(

        () => compararIndicador(

            'gastos',

            '1.005',

            '2'

        )

    );

});


// ==========================================
// INTEGRACIÓN CON PERIODOS Y FINANZAS
// ==========================================

test(
    'compara rutas con meses de distinta duración',

    () => {

        const p = resolverPeriodo(

            {

                periodo: 'mes_anterior'

            },

            '2026-03-15'

        );


        const r = compararResumen(

            resumirRuta([], '5'),

            resumirRuta([], '10'),

            p

        );


        // Febrero y enero tienen diferente
        // cantidad de días.

        assert.equal(

            r.distintaDuracion,

            true

        );


        // La pérdida se redujo en cinco.

        assert.equal(

            r.indicadores.resultadoOperativo
                .diferencia,

            '5.00'

        );


        // Los gastos disminuyeron un 50%.

        assert.equal(

            r.indicadores.gastos.porcentaje,

            '-50.00'

        );

    }

);


// ==========================================
// COMPARACIÓN DESACTIVADA
// ==========================================

test(
    'respeta la comparación desactivada',

    () => {

        const p = resolverPeriodo(

            {

                comparar: 'ninguna'

            },

            '2026-03-15'

        );


        assert.equal(

            compararResumen(

                {},

                null,

                p

            ),

            null

        );

    }

);
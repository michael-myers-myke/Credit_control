const test = require('node:test');

const assert = require('node:assert/strict');

const {

    distribuirRecaudo,

    resumirRuta

} = require('../../utils/dashboardFinanzas');


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const base = {

    creditoId: 1,

    capital: '1000000',

    totalCredito: '1200000'

};


function fila(

    pagadoAntes,

    pagadoPeriodo,

    creditoId = 1

) {

    return {

        ...base,

        creditoId,

        pagadoAntes,

        pagadoPeriodo

    };

}


// ==========================================
// DISTRIBUCIÓN DEL RECAUDO
// ==========================================

const escenarios = [

    [
        'sin pagos',
        '0',
        '0',
        '0.00',
        '0.00',
        '1000000.00'
    ],

    [
        'parcial',
        '0',
        '60000',
        '60000.00',
        '0.00',
        '940000.00'
    ],

    [
        'límite exacto',
        '940000',
        '60000',
        '60000.00',
        '0.00',
        '0.00'
    ],

    [
        'cruza el capital',
        '960000',
        '60000',
        '40000.00',
        '20000.00',
        '0.00'
    ],

    [
        'solo intereses',
        '1020000',
        '180000',
        '0.00',
        '180000.00',
        '0.00'
    ],

    [
        'centavos',
        '999999.99',
        '0.03',
        '0.01',
        '0.02',
        '0.00'
    ]

];


for (const [

    nombre,

    antes,

    pago,

    recuperado,

    intereses,

    pendiente

] of escenarios) {


    test(nombre, () => {

        assert.deepEqual(

            distribuirRecaudo(

                fila(antes, pago)

            ),

            {

                capitalRecuperado: recuperado,

                interesesRecaudados: intereses,

                capitalPendiente: pendiente

            }

        );

    });

}


// ==========================================
// CONSOLIDACIÓN DE CRÉDITOS
// ==========================================

test(
    'separa créditos y descuenta los gastos una sola vez',

    () => {

        assert.deepEqual(

            resumirRuta(

                [

                    fila('960000', '60000'),

                    fila('0', '60000', 2)

                ],

                '5000'

            ),

            {

                recaudado: '120000.00',

                capitalRecuperado: '100000.00',

                interesesRecaudados: '20000.00',

                gastos: '5000.00',

                resultadoOperativo: '15000.00'

            }

        );

    }
);


// ==========================================
// RESULTADO OPERATIVO NEGATIVO
// ==========================================

test('gastos sin pagos', () => {

    assert.equal(

        resumirRuta(

            [],

            '10'

        ).resultadoOperativo,

        '-10.00'

    );

});


// ==========================================
// CONTINUIDAD ENTRE PERIODOS
// ==========================================

test(
    'periodos consecutivos conservan los intereses',

    () => {

        const calcular = (a, b) =>

            distribuirRecaudo(

                fila(a, b)

            ).interesesRecaudados;


        // Primer periodo.

        assert.equal(

            calcular('0', '960000'),

            '0.00'

        );


        // Segundo periodo comparado con
        // el recaudo acumulado.

        assert.equal(

            calcular('960000', '60000'),

            calcular('0', '1020000')

        );

    }
);


// ==========================================
// PROTECCIÓN CONTRA SOBREPAGOS
// ==========================================

test('rechaza sobrepago', () => {

    assert.throws(

        () => distribuirRecaudo(

            fila('1200000', '1')

        )

    );

});


// ==========================================
// PROTECCIÓN CONTRA IMPORTES NEGATIVOS
// ==========================================

test('rechaza negativos', () => {

    assert.throws(

        () => distribuirRecaudo(

            fila('0', '-1')

        )

    );

});


// ==========================================
// PROTECCIÓN CONTRA CRÉDITOS DUPLICADOS
// ==========================================

test('rechaza duplicados', () => {

    assert.throws(

        () => resumirRuta(

            [

                fila('0', '1'),

                fila('0', '1')

            ],

            '0'

        )

    );

});
const test = require('node:test');

const assert = require('node:assert/strict');


const {

    resolverPeriodo

} = require('../../utils/dashboardPeriodos');


// ==========================================
// FECHA DE REFERENCIA
// ==========================================

const hoy = '2026-03-15';


// ==========================================
// ESCENARIOS DE PERIODOS
// ==========================================

const casos = [

    [

        'hoy',

        '03-15',

        '03-15',

        '03-14',

        '03-14'

    ],

    [

        'ayer',

        '03-14',

        '03-14',

        '03-13',

        '03-13'

    ],

    [

        'semana',

        '03-09',

        '03-15',

        '03-02',

        '03-08'

    ],

    [

        'semana_anterior',

        '03-02',

        '03-08',

        '02-23',

        '03-01'

    ],

    [

        'mes',

        '03-01',

        '03-15',

        '02-01',

        '02-15'

    ],

    [

        'mes_anterior',

        '02-01',

        '02-28',

        '01-01',

        '01-31'

    ],

    [

        'ultimos_30_dias',

        '02-14',

        '03-15',

        '01-15',

        '02-13'

    ]

];


// ==========================================
// VALIDAR PERIODOS Y COMPARACIONES
// ==========================================

for (const [

    periodo,

    ...fechas

] of casos) {


    test(periodo, () => {

        const {

            actual: a,

            comparacion: b

        } = resolverPeriodo(

            { periodo },

            hoy

        );


        assert.deepEqual(

            [

                a.desde,

                a.hasta,

                b.desde,

                b.hasta

            ],

            fechas.map(

                f => '2026-' + f

            )

        );

    });

}


// ==========================================
// SEMANA ACTUAL INCOMPLETA
// ==========================================

test('semana parcial', () => {

    const r = resolverPeriodo(

        {

            periodo: 'semana'

        },

        '2026-03-11'

    );


    assert.deepEqual(

        r.comparacion,

        {

            desde: '2026-03-02',

            hasta: '2026-03-04',

            dias: 3

        }

    );

});


// ==========================================
// RANGO PERSONALIZADO
// ==========================================

test('personalizado inclusivo', () => {

    const r = resolverPeriodo(

        {

            periodo: 'personalizado',

            desde: '2026-01-01',

            hasta: '2026-01-03'

        },

        hoy

    );


    assert.deepEqual(

        r.comparacion,

        {

            desde: '2025-12-29',

            hasta: '2025-12-31',

            dias: 3

        }

    );

});


// ==========================================
// TRIMESTRES Y AÑOS
// ==========================================

test('trimestre y año', () => {

    const fin = periodo =>

        resolverPeriodo(

            { periodo },

            hoy

        ).comparacion.hasta;


    assert.equal(

        fin('trimestre'),

        '2025-12-15'

    );


    assert.equal(

        fin('trimestre_anterior'),

        '2025-09-30'

    );


    assert.equal(

        fin('anio'),

        '2025-03-15'

    );


    assert.equal(

        fin('anio_anterior'),

        '2024-12-31'

    );

});


// ==========================================
// AÑOS BISIESTOS
// ==========================================

test('febrero y año bisiesto', () => {

    assert.equal(

        resolverPeriodo(

            {},

            '2024-03-31'

        ).comparacion.dias,

        29

    );


    const r = resolverPeriodo(

        {

            comparar: 'anio_anterior'

        },

        '2024-02-29'

    );


    assert.equal(

        r.comparacion.hasta,

        '2023-02-28'

    );

});


// ==========================================
// ZONA HORARIA DE COLOMBIA
// ==========================================

test('medianoche en Colombia', t => {

    t.mock.timers.enable({

        apis: ['Date'],

        now: Date.parse(
            '2026-01-01T04:59:59Z'
        )

    });


    // En Colombia todavía es 31 de diciembre.

    assert.equal(

        resolverPeriodo().actual.hasta,

        '2025-12-31'

    );


    // Avanzar un segundo.

    t.mock.timers.tick(1000);


    // En Colombia comienza el nuevo año.

    assert.equal(

        resolverPeriodo().actual.hasta,

        '2026-01-01'

    );

});


// ==========================================
// CONSULTA SIN COMPARACIÓN
// ==========================================

test('sin comparación', () => {

    assert.equal(

        resolverPeriodo(

            {

                comparar: 'ninguna'

            },

            hoy

        ).comparacion,

        null

    );

});


// ==========================================
// FILTROS INVÁLIDOS
// ==========================================

test('rechaza filtros inválidos', () => {

    const filtrosInvalidos = [

        {

            periodo: 'otro'

        },

        {

            comparar: 'otro'

        },

        {

            periodo: 'personalizado',

            desde: '2026-02-29',

            hasta: hoy

        },

        {

            periodo: 'personalizado',

            desde: hoy,

            hasta: '2026-01-01'

        },

        {

            periodo: 'personalizado',

            desde: hoy,

            hasta: '2026-03-16'

        }

    ];


    for (const filtro of filtrosInvalidos) {

        assert.throws(

            () => resolverPeriodo(

                filtro,

                hoy

            ),

            RangeError

        );

    }

});
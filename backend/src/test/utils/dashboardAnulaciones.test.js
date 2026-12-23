const test = require('node:test');

const assert = require('node:assert/strict');


const {

    resumirAnulaciones

} = require('../../utils/dashboardAnulaciones');


// ==========================================
// DATOS DE PRUEBA
// ==========================================

const devolucion = {

    tipo: 'devolucion',

    credito_id: 7,

    ruta_id: 2,

    fecha: '2026-02-01',

    monto: '100000.00'

};


const fila = {

    creditoId: 7,

    rutaId: 2,

    estado: 'cancelado',

    tienePagos: false,

    capital: '100000',

    fechaDesembolso: '2026-01-31',

    tipoCancelacion: 'devolucion_completa',

    devolucion

};


const enero = filas => resumirAnulaciones(

    filas,

    '2026-01-01',

    '2026-01-31'

);


const monto = '100000.00';

const cero = '0.00';


// ==========================================
// ERROR DE REGISTRO
// ==========================================

test(
    'error de registro excluido desde el origen',

    () => {

        const error = {

            ...fila,

            tipoCancelacion: 'error_registro',

            devolucion: null

        };


        assert.deepEqual(

            enero([error]),

            enero([])

        );

    }
);


// ==========================================
// DESEMBOLSO ANTERIOR A LA DEVOLUCIÓN
// ==========================================

test(
    'enero conserva el desembolso y el capital pendiente',

    () => {

        assert.deepEqual(

            enero([fila]),

            {

                desembolsado: monto,

                capitalDevuelto: cero,

                capitalPendienteAlCorte: monto

            }

        );

    }
);


// ==========================================
// DEVOLUCIÓN EN UN PERIODO POSTERIOR
// ==========================================

test(
    'febrero registra solo la devolución',

    () => {

        assert.deepEqual(

            resumirAnulaciones(

                [fila],

                '2026-02-01',

                '2026-02-28'

            ),

            {

                desembolsado: cero,

                capitalDevuelto: monto,

                capitalPendienteAlCorte: cero

            }

        );

    }
);


// ==========================================
// DESEMBOLSO Y DEVOLUCIÓN EL MISMO DÍA
// ==========================================

test(
    'ambos movimientos en el mismo día',

    () => {

        const mismoDia = {

            ...fila,

            fechaDesembolso: devolucion.fecha

        };


        assert.deepEqual(

            resumirAnulaciones(

                [mismoDia],

                devolucion.fecha,

                devolucion.fecha

            ),

            {

                desembolsado: monto,

                capitalDevuelto: monto,

                capitalPendienteAlCorte: cero

            }

        );

    }
);


// ==========================================
// VALIDACIONES DE INCONSISTENCIA
// ==========================================

const inconsistencias = [

    [

        'pagos asociados',

        {
            tienePagos: true
        }

    ],

    [

        'sin movimiento',

        {
            devolucion: null
        }

    ],

    [

        'otra ruta',

        {
            rutaId: 3
        }

    ],

    [

        'otro crédito',

        {
            creditoId: 8
        }

    ],

    [

        'importe distinto',

        {
            capital: '99999'
        }

    ],

    [

        'fecha invertida',

        {
            fechaDesembolso: '2026-02-02'
        }

    ],

    [

        'error con devolución',

        {
            tipoCancelacion: 'error_registro'
        }

    ]

];


for (const [

    nombre,

    cambio

] of inconsistencias) {


    test(nombre, () => {

        assert.throws(

            () => enero([

                {

                    ...fila,

                    ...cambio

                }

            ])

        );

    });

}


// ==========================================
// PROTECCIÓN CONTRA DUPLICADOS
// ==========================================

test('evita duplicados', () => {

    assert.throws(

        () => enero([

            fila,

            fila

        ])

    );

});


// ==========================================
// VALIDACIÓN DEL PERIODO
// ==========================================

test('rechaza periodo invertido', () => {

    assert.throws(

        () => resumirAnulaciones(

            [],

            '2026-02-01',

            '2026-01-31'

        )

    );

});
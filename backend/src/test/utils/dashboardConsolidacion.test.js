const test = require('node:test');

const assert = require('node:assert/strict');


const {

    consolidarPeriodo

} = require('../../utils/dashboardConsolidacion');


// ==========================================
// PERIODO DE PRUEBA
// ==========================================

const enero = {

    desde: '2026-01-01',

    hasta: '2026-01-31'

};


// ==========================================
// RUTA NORTE
// ==========================================

const norte = {

    rutaId: 1,

    nombre: 'Norte',

    gastos: '4.25',

    anulados: [],

    creditos: [

        {

            creditoId: 1,

            rutaId: 1,

            estado: 'activo',

            fechaDesembolso: '2025-12-01',

            capital: '100',

            totalCredito: '120',

            pagadoAntes: '90',

            pagadoPeriodo: '25'

        }

    ]

};


// ==========================================
// RUTA SUR
// ==========================================

const sur = {

    rutaId: 2,

    nombre: 'Sur',

    gastos: '3.50',

    anulados: [],

    creditos: [

        {

            creditoId: 2,

            rutaId: 2,

            estado: 'activo',

            fechaDesembolso: '2026-01-31',

            capital: '50',

            totalCredito: '60',

            pagadoAntes: '0',

            pagadoPeriodo: '10'

        }

    ]

};


// ==========================================
// CONSOLIDACIÓN DE VARIAS RUTAS
// ==========================================

test(
    'consolida dos rutas con ganancia y pérdida',

    () => {


        const {

            rutas,

            general

        } = consolidarPeriodo(

            [norte, sur],

            enero

        );


        // Resultado operativo de la ruta Norte.

        assert.equal(

            rutas[0].resumen.resultadoOperativo,

            '10.75'

        );


        // Resultado operativo de la ruta Sur.

        assert.equal(

            rutas[1].resumen.resultadoOperativo,

            '-3.50'

        );


        // Resultado consolidado del negocio.

        assert.deepEqual(

            general,

            {

                recaudado: '35.00',

                capitalRecuperado: '20.00',

                interesesRecaudados: '15.00',

                gastos: '7.75',

                resultadoOperativo: '7.25',

                desembolsado: '50.00',

                capitalDevuelto: '0.00',

                capitalPendienteAlCorte: '40.00'

            }

        );

    }

);


// ==========================================
// RUTAS SIN ACTIVIDAD
// ==========================================

test(
    'distingue ausencia de rutas de una ruta sin actividad',

    () => {


        // Usuario sin rutas disponibles.

        assert.equal(

            consolidarPeriodo(

                [],

                enero

            ).general,

            null

        );


        // Ruta existente sin operaciones.

        const vacia = {

            ...sur,

            creditos: [],

            gastos: '0'

        };


        assert.equal(

            consolidarPeriodo(

                [vacia],

                enero

            ).general.recaudado,

            '0.00'

        );

    }

);


// ==========================================
// PROTECCIÓN CONTRA RUTAS DUPLICADAS
// ==========================================

test('rechaza rutas duplicadas', () => {


    assert.throws(

        () => consolidarPeriodo(

            [norte, norte],

            enero

        ),

        /Ruta/

    );

});


// ==========================================
// PROTECCIÓN DE PERTENENCIA DE CRÉDITOS
// ==========================================

test('rechaza créditos de otra ruta', () => {


    const mezcla = {

        ...sur,

        creditos: norte.creditos

    };


    assert.throws(

        () => consolidarPeriodo(

            [mezcla],

            enero

        ),

        /otra ruta/

    );

});
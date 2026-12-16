
const { test } = require('node:test');

const assert = require('node:assert/strict');

const {
    formatearVistaPreviaCredito
} = require('../../utils/formatearVistaPreviaCredito');


const datosQA = {

    clienteId: 1,

    monto: '100000.00',

    tasaInteres: '10.00',

    numCuotas: 2,

    periodicidad: 'semanal',

    fechaDesembolso: '2026-12-01',

    cuotas: [

        {

            numero: 1,

            fechaVencimiento: '2026-12-08',

            valor: '55000.00'

        },

        {

            numero: 2,

            fechaVencimiento: '2026-12-15',

            valor: '55000.00'

        }

    ]

};


test('Adapta los resultados al contrato de vista previa', () => {

    const resultado =
        formatearVistaPreviaCredito(datosQA);

    assert.equal(resultado.cliente_id, 1);

    assert.equal(resultado.monto, '100000.00');

    assert.equal(resultado.num_cuotas, 2);

    assert.equal(resultado.cuotas.length, 2);

    assert.equal(resultado.total_credito, '110000.00');

});


test('Conserva el formato de las cuotas', () => {

    const resultado =
        formatearVistaPreviaCredito(datosQA);

    assert.deepEqual(resultado.cuotas[0], {

        numero_cuota: 1,

        fecha_vencimiento: '2026-12-08',

        valor: '55000.00'

    });

});


test('La respuesta puede serializarse como JSON', () => {

    const resultado =
        formatearVistaPreviaCredito(datosQA);

    assert.doesNotThrow(() => {

        JSON.stringify(resultado);

    });

});

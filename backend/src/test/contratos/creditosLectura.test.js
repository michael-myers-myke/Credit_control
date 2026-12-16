
const test = require('node:test');
const assert = require('node:assert/strict');


// Respuesta ficticia para validar el contrato
const creditoFixture = {

    id: 101,

    cliente_id: 25,

    cliente: 'Cliente QA',

    documento: '990000001',

    ruta_id: 3,

    ruta: 'Ruta QA',

    ruta_activa: true,

    ciudad_id: 1,

    ciudad: 'Ciudad QA',

    monto: '100000.00',

    tasa_interes: '10.00',

    num_cuotas: 2,

    periodicidad: 'semanal',

    fecha_desembolso: '2026-12-01',

    estado: 'activo',

    estado_consulta: 'activo',

    total_credito: '110000.00',

    total_pagado: '55000.00',

    saldo_pendiente: '55000.00',

    cuotas_pagadas: 1,

    cuotas_pendientes: 1,

    tiene_pagos: true,

    cuotas: [

        {
            id: 501,
            numero_cuota: 1,
            fecha_vencimiento: '2026-12-08',
            valor: '55000.00',
            total_pagado: '55000.00',
            saldo_pendiente: '0.00',
            estado: 'pagada',
            estado_consulta: 'pagada'
        },

        {
            id: 502,
            numero_cuota: 2,
            fecha_vencimiento: '2026-12-15',
            valor: '55000.00',
            total_pagado: '0.00',
            saldo_pendiente: '55000.00',
            estado: 'pendiente',
            estado_consulta: 'pendiente'
        }

    ]

};


test('El contrato utiliza identificadores enteros', () => {

    for (const campo of [
        'id',
        'cliente_id',
        'ruta_id',
        'ciudad_id'
    ]) {

        assert.ok(
            Number.isInteger(creditoFixture[campo])
        );

        assert.ok(creditoFixture[campo] > 0);

    }

});


test('Los importes se representan como strings decimales', () => {

    const campos = [

        'monto',
        'tasa_interes',
        'total_credito',
        'total_pagado',
        'saldo_pendiente'

    ];

    for (const campo of campos) {

        assert.equal(
            typeof creditoFixture[campo],
            'string'
        );

        assert.match(
            creditoFixture[campo],
            /^\d+\.\d{2}$/
        );

    }

});


test('Las fechas utilizan formato YYYY-MM-DD', () => {

    const formato = /^\d{4}-\d{2}-\d{2}$/;

    assert.match(
        creditoFixture.fecha_desembolso,
        formato
    );

    for (const cuota of creditoFixture.cuotas) {

        assert.match(
            cuota.fecha_vencimiento,
            formato
        );

    }

});


test('El contrato distingue ambos campos de estado', () => {

    assert.equal(
        typeof creditoFixture.estado,
        'string'
    );

    assert.equal(
        typeof creditoFixture.estado_consulta,
        'string'
    );

    for (const cuota of creditoFixture.cuotas) {

        assert.equal(typeof cuota.estado, 'string');

        assert.equal(
            typeof cuota.estado_consulta,
            'string'
        );

    }

});


test('El detalle contiene las cuotas en orden', () => {

    assert.ok(Array.isArray(creditoFixture.cuotas));

    assert.equal(
        creditoFixture.cuotas.length,
        creditoFixture.num_cuotas
    );

    creditoFixture.cuotas.forEach((cuota, index) => {

        assert.equal(
            cuota.numero_cuota,
            index + 1
        );

    });

});

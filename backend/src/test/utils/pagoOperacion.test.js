const test = require('node:test');
const assert = require('node:assert/strict');

const {
    normalizarMonto,
    coincidenDatosPago
} = require('../../utils/pagoOperacion');


test('Normaliza importes equivalentes', () => {

    assert.equal(
        normalizarMonto('10000'),
        normalizarMonto('10000.00')
    );

});


test('Conserva exactamente los centavos', () => {

    assert.equal(
        normalizarMonto('100.25'),
        10025n
    );

});


test('Rechaza importes inválidos', () => {

    const invalidos = [
        '0',
        '-100',
        '10.123',
        '10000000000',
        'abc',
        null,
        true
    ];

    for (const monto of invalidos) {

        assert.throws(
            () => normalizarMonto(monto)
        );

    }

});


test('Reconoce operaciones equivalentes', () => {

    const original = {
        cuota_id: 1,
        monto: '10000.00',
        metodo_pago: 'efectivo'
    };

    const solicitud = {
        cuotaId: 1,
        monto: '10000',
        metodoPago: 'efectivo'
    };

    assert.equal(
        coincidenDatosPago(original, solicitud),
        true
    );

});


test('Detecta modificaciones de los datos', () => {

    const original = {
        cuota_id: 1,
        monto: '10000.00',
        metodo_pago: 'efectivo'
    };

    const solicitud = {
        cuotaId: 1,
        monto: '10000',
        metodoPago: 'efectivo'
    };

    const cambios = [
        { cuotaId: 2 },
        { monto: '20000' },
        { metodoPago: 'transferencia' }
    ];

    for (const cambio of cambios) {

        assert.equal(
            coincidenDatosPago(
                original,
                { ...solicitud, ...cambio }
            ),
            false
        );

    }

});
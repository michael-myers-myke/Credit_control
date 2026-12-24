const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularCuotas } = require('../../utils/calcularCuotas');
const { formatearVistaPreviaCredito } = require('../../utils/formatearVistaPreviaCredito');
const { aCentavos } = require('../../utils/dinero');

const datos = {
    clienteId: 1, monto: '100000.00', tasaInteres: '10.00',
    numCuotas: 3, periodicidad: 'semanal', fechaDesembolso: '2024-02-22'
};

test('la vista previa concilia capital, interés y última cuota en año bisiesto', () => {
    const cuotas = calcularCuotas(datos);
    const vista = formatearVistaPreviaCredito({ ...datos, cuotas });
    assert.equal(vista.intereses, '10000.00');
    assert.equal(vista.total_credito, '110000.00');
    assert.deepEqual(cuotas.map(c => c.valor), ['36666.66', '36666.66', '36666.68']);
    assert.deepEqual(cuotas.map(c => c.fechaVencimiento), ['2024-02-29', '2024-03-07', '2024-03-14']);
});

test('quincenas de 15 días, cambio de año y tasa cero', () => {
    const cuotas = calcularCuotas({ ...datos, periodicidad: 'quincenal',
        fechaDesembolso: '2025-12-20', tasaInteres: '0', numCuotas: 2 });
    assert.deepEqual(cuotas.map(c => c.fechaVencimiento), ['2026-01-04', '2026-01-19']);
    assert.deepEqual(cuotas.map(c => c.valor), ['50000.00', '50000.00']);
});

test('redondea medio centavo hacia arriba y conserva el total de 1 a 365 cuotas', () => {
    for (let numCuotas = 1; numCuotas <= 365; numCuotas++) {
        const cuotas = calcularCuotas({ ...datos, monto: '100.05', numCuotas });
        assert.equal(cuotas.length, numCuotas);
        assert.equal(cuotas.reduce((total, c) => total + aCentavos(c.valor), 0n), 11006n);
    }
});

test('rechaza fechas imposibles, cuotas en cero, exceso de precisión y desbordamiento', () => {
    for (const cambio of [
        { fechaDesembolso: '2025-02-29' }, { numCuotas: 366 }, { numCuotas: 0 },
        { monto: '0.01' }, { tasaInteres: '10.001' }, { monto: '1.234' },
        { monto: '9999999999.99', numCuotas: 1 }
    ]) assert.throws(() => calcularCuotas({ ...datos, ...cambio }), { status: 400 });
});

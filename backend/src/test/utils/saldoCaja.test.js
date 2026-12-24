const { test } = require('node:test');
const assert = require('node:assert/strict');
const { saldoFinalCentavos, validarImportesRevisados } = require('../../utils/saldoCaja');

test('el saldo acumulado incluye movimientos y cobros menos préstamos y gastos', () => {
    assert.equal(saldoFinalCentavos({
        movimientos: '200000.10', cobrado_acum: '30000.20',
        prestado_acum: '100000.00', gastos_acum: '12000.01'
    }), 11800029n);
});

test('compara importes en centavos, incluso con movimientos netos negativos', () => {
    const actuales = { caja_final: 10000n, movimientos: -501n };
    const revision = { caja_final: '100', movimientos: '-5.01' };
    assert.doesNotThrow(() => validarImportesRevisados(revision, actuales));
    assert.throws(() => validarImportesRevisados(
        { ...revision, movimientos: '-5.00' }, actuales
    ), { status: 409 });
});

test('rechaza importes incompletos, imprecisos o no monetarios', () => {
    for (const caja_final of [undefined, null, '0.001', '1e3', [], '']) {
        assert.throws(() => validarImportesRevisados({ caja_final }, { caja_final: 0n }), { status: 400 });
    }
});

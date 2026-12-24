const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
    iniciarEntorno, cerrarEntorno, crearEscenarioFinanciero, solicitar,
    crearDatosPago, registrarPago, consultarCierreQA, randomUUID
} = require('../helpers/pagosTestHelpers');

before(iniciarEntorno);
after(cerrarEntorno);

async function consultar({ administrador, rutaId, fecha }) {
    const { status, body } = await solicitar('/caja?ruta_id=' + rutaId + '&fecha=' + fecha,
        { usuario: administrador });
    assert.equal(status, 200);
    return body;
}

function cerrar({ administrador, rutaId, fecha }, caja) {
    return solicitar('/cierres', {
        usuario: administrador, method: 'POST',
        datos: { ruta_id: rutaId, fecha, revision: { caja_final: caja.caja_final, ...caja.dia } }
    });
}

function movimiento({ administrador, rutaId }, revision, tipo = 'retiro') {
    return solicitar('/caja/movimientos', {
        usuario: administrador, method: 'POST',
        datos: { ruta_id: rutaId, tipo, monto: '1000.01', revision }
    });
}

test('dos retiros simultáneos sobre el mismo saldo solo descuentan una vez', async () => {
    const e = await crearEscenarioFinanciero();
    const revision = { fecha: e.fecha, caja_final: '100000.00' };
    const respuestas = await Promise.all([movimiento(e, revision), movimiento(e, revision)]);
    assert.deepEqual(respuestas.map(r => r.status).sort(), [201, 409]);
    assert.equal((await consultar(e)).caja_final, '98999.99');
});

test('rechaza revisiones incompletas y formularios de otra jornada sin alterar caja', async () => {
    const e = await crearEscenarioFinanciero();
    assert.equal((await movimiento(e, { fecha: e.fecha })).status, 400);
    assert.equal((await movimiento(e, { fecha: '2000-01-01', caja_final: '100000' }, 'aporte')).status, 409);
    assert.equal((await cerrar(e, { caja_final: '100000' })).status, 400);
    assert.equal((await consultar(e)).caja_final, '100000.00');
    assert.equal(await consultarCierreQA(e), null);
});

test('un pago y un gasto compensados invalidan el cierre aunque el saldo final coincida', async () => {
    assert.equal(process.env.GASTOS_REGISTRO_QA, 'true');
    const e = await crearEscenarioFinanciero();
    const antes = await consultar(e);
    const pago = await registrarPago(e.cobrador, crearDatosPago(e), randomUUID());
    assert.equal(pago.status, 201);
    const gasto = await solicitar('/gastos', {
        usuario: e.cobrador, method: 'POST', idempotencyKey: randomUUID(),
        datos: { ruta_id: e.rutaId, descripcion: 'Transporte ficticio QA', monto: '30000.00',
            categoria: 'Transporte', fecha_operacion: e.fecha }
    });
    assert.equal(gasto.status, 201);
    const despues = await consultar(e);
    assert.equal(despues.caja_final, antes.caja_final);
    assert.equal((await cerrar(e, antes)).status, 409);
    assert.equal(await consultarCierreQA(e), null);
    const cierre = await cerrar(e, despues);
    assert.equal(cierre.status, 201);
    assert.equal(cierre.body.caja_final, '100000.00');
    assert.equal(cierre.body.total_gastos, '30000.00');
    assert.equal(cierre.body.total_cobrado, '30000.00');
    assert.equal(cierre.body.total_prestado, '100000.00');
    assert.equal((await cerrar(e, despues)).status, 409);
    const revision = { fecha: e.fecha, caja_final: despues.caja_final };
    assert.equal((await movimiento(e, revision)).status, 409);
    const reabrir = usuario => solicitar('/cierres/reabrir', {
        usuario, method: 'POST', datos: { ruta_id: e.rutaId, fecha: e.fecha }
    });
    assert.equal((await reabrir(e.cobrador)).status, 403);
    assert.equal((await reabrir(e.administrador)).status, 200);
    assert.equal((await movimiento(e, revision)).status, 201);
    const nuevo = await cerrar(e, await consultar(e));
    assert.equal(nuevo.status, 201);
    assert.equal(nuevo.body.caja_final, '98999.99');
    assert.notEqual(nuevo.body.id, cierre.body.id);
});

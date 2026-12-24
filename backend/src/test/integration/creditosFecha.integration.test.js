const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
    iniciarEntorno, cerrarEntorno, crearEscenarioFinanciero, cerrarDiaQA, solicitar, randomUUID
} = require('../helpers/pagosTestHelpers');

before(iniciarEntorno);
after(cerrarEntorno);

test('El crédito semanal histórico respeta el saldo de la ruta y calcula desde el desembolso', async () => {
    const e = await crearEscenarioFinanciero();
    const pool = require('../../db/pool');
    const crear = () => solicitar('/creditos', {
        usuario: e.administrador,
        method: 'POST',
        idempotencyKey: randomUUID(),
        datos: {
            cliente_id: e.clienteId,
            monto: '70000.00',
            tasa_interes: '10.00',
            num_cuotas: 3,
            periodicidad: 'semanal',
            fecha_desembolso: '2024-11-11'
        }
    });

    // La base de hoy no puede financiar un desembolso anterior.
    const sinFondos = await crear();
    assert.equal(sinFondos.status, 409, JSON.stringify(sinFondos.body));
    assert.match(sinFondos.body.message, /saldo insuficiente/i);

    await pool.query(`
        UPDATE caja_movimientos SET fecha = '2024-11-10'
        WHERE ruta_id = $1 AND tipo = 'base_inicial'
    `, [e.rutaId]);
    const creado = await crear();
    assert.equal(creado.status, 201, JSON.stringify(creado.body));
    assert.equal(creado.body.fecha_desembolso, '2024-11-11');
    const { rows } = await pool.query(`
        SELECT to_char(fecha_vencimiento, 'YYYY-MM-DD') AS fecha
        FROM cuotas WHERE credito_id = $1 ORDER BY numero_cuota
    `, [creado.body.id]);
    assert.deepEqual(rows.map(c => c.fecha), ['2024-11-18', '2024-11-25', '2024-12-02']);

    const cierre = await cerrarDiaQA(e.administrador, e);
    assert.ok([200, 201].includes(cierre.status), JSON.stringify(cierre.body));
    const bloqueado = await crear();
    assert.equal(bloqueado.status, 409);
    assert.match(bloqueado.body.message, /cierres contables/i);
});

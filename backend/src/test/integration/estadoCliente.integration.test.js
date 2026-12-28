const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
    iniciarEntorno, cerrarEntorno, crearEscenarioFinanciero, solicitar, randomUUID
} = require('../helpers/pagosTestHelpers');

before(iniciarEntorno);
after(cerrarEntorno);

test('Deshabilitar excluye al cliente del cobro y bloquea nuevos créditos hasta reactivarlo', async () => {
    const { administrador, cobrador, rutaId } = await crearEscenarioFinanciero();
    const documento = randomUUID().slice(0, 18);
    const pool = require('../../db/pool');
    const { rows: [{ id }] } = await pool.query(
        "INSERT INTO clientes (ruta_id, creado_por, documento, nombre) VALUES ($1,$2,$3,'Cliente ficticio QA') RETURNING id",
        [rutaId, administrador.id, documento]
    );
    const cambiar = (usuario, activo) => solicitar(`/clientes/${id}/estado`, {
        usuario, method: 'PATCH', datos: { activo, documento }
    });
    const listado = async usuario => {
        const respuesta = await solicitar('/clientes', { usuario });
        assert.equal(respuesta.status, 200);
        return respuesta.body.find(cliente => cliente.id === id);
    };

    assert.equal((await cambiar(cobrador, false)).status, 403);
    assert.equal((await listado(cobrador)).activo, true);
    assert.equal((await cambiar(administrador, false)).status, 200);
    assert.equal(await listado(cobrador), undefined);
    assert.equal((await listado(administrador)).activo, false);
    const credito = await solicitar('/creditos', {
        usuario: administrador, method: 'POST', idempotencyKey: randomUUID(),
        datos: {
            cliente_id: id, monto: '70000.00', tasa_interes: '10.00',
            num_cuotas: 3, periodicidad: 'semanal', fecha_desembolso: '2024-11-11'
        }
    });
    assert.equal(credito.status, 409, JSON.stringify(credito.body));
    assert.match(credito.body.message, /deshabilitado/i);
    assert.equal((await cambiar(administrador, true)).status, 200);
    assert.equal((await listado(cobrador)).activo, true);
});

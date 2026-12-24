const { test } = require('node:test');
const assert = require('node:assert/strict');
const { opcionesServidor, enProduccion } = require('../../produccion');

const env = {
    NODE_ENV: 'production', OPERACIONES_PRODUCCION: 'true',
    DB_HOST: 'localhost', DB_USER: 'qa', DB_PASSWORD: 'qa', DB_NAME: 'qa',
    DB_PORT: '5432', JWT_SECRET: 'x'.repeat(32), FRONTEND_ORIGIN: 'https://app.example.org'
};

test('producción requiere origen exacto, configuración y confirmación explícita', () => {
    assert.deepEqual(opcionesServidor(env), { origin: env.FRONTEND_ORIGIN });
    for (const cambio of [
        { JWT_SECRET: 'corto' }, { FRONTEND_ORIGIN: '*' }, { FRONTEND_ORIGIN: 'http://app.example.org' },
        { DB_NAME: '' }, { DB_PORT: 'abc' }, { PAGOS_REGISTRO_QA: 'true' },
        { GASTOS_REGISTRO_QA: 'true' }, { OPERACIONES_PRODUCCION: '' }
    ]) assert.throws(() => opcionesServidor({ ...env, ...cambio }));
    assert.equal(enProduccion({ ...env, NODE_ENV: 'development' }), false);
    assert.throws(() => opcionesServidor({ ...env, NODE_ENV: 'development' }));
    assert.deepEqual(opcionesServidor({ NODE_ENV: 'development' }), {});
});

test('pagos y gastos solo aceptan el modo productivo explícito', t => {
    const anterior = process.env;
    t.after(() => { process.env = anterior; });
    for (const permitir of [
        require('../../middlewares/pagosQA').permitirRegistroPagosQA,
        require('../../middlewares/gastosQA').permitirRegistroGastosQA
    ]) {
        process.env = { ...env };
        assert.equal(permitir({}, {}, () => true), true);
        delete process.env.OPERACIONES_PRODUCCION;
        permitir({}, { status: n => { assert.equal(n, 403); return { json() {} }; } }, assert.fail);
    }
});

test('API en producción limita el origen y exige autenticación sin consultar datos', async t => {
    const anterior = process.env;
    process.env = { ...env };
    t.after(() => { process.env = anterior; });
    // Al importar el pool, evita que dotenv mezcle el .env local con este entorno simulado.
    t.mock.method(require('dotenv'), 'config', () => ({ parsed: {} }));
    const app = require('../../app');
    const server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    for (const ruta of ['pagos', 'gastos', 'creditos']) {
        const respuesta = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + ruta, {
            method: 'POST', headers: { Origin: 'https://otro.example.org' }
        });
        assert.equal(respuesta.status, 401);
        assert.equal(respuesta.headers.get('access-control-allow-origin'), env.FRONTEND_ORIGIN);
        assert.equal(respuesta.headers.get('cache-control'), 'no-store');
    }
});

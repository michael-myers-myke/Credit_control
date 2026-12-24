const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const pool = require('../../db/pool');
const { listarCuotasPendientes, obtenerResumenPagos } = require('../../models/pagosModel');

test('Prioriza todas las cuotas de la fecha de operación y conserva el alcance del cobrador', async t => {
    const db = new PGlite();
    t.after(() => db.close());
    t.mock.method(pool, 'query', db.query.bind(db));
    await db.exec(`
        CREATE TABLE ciudades (id int, nombre text);
        CREATE TABLE rutas (id int, nombre text, activa boolean, id_ciudad int, cobrador_id int);
        CREATE TABLE clientes (id int, nombre text, documento text);
        CREATE TABLE creditos (id int, cliente_id int, ruta_id int, estado text, fecha_desembolso date);
        CREATE TABLE cuotas (id int, credito_id int, numero_cuota int, fecha_vencimiento date, valor numeric, estado text);
        CREATE TABLE pagos (cuota_id int, monto numeric, ruta_id int DEFAULT 1, fecha_pago timestamptz);
        INSERT INTO ciudades VALUES (1,'Bogotá');
        INSERT INTO rutas VALUES (1,'Centro',true,1,7);
        INSERT INTO clientes VALUES (1,'Ana','123');
        INSERT INTO creditos VALUES (1,1,1,'activo','2026-01-01');
        INSERT INTO cuotas
        SELECT n,1,n,DATE '2026-01-15',100,'pendiente' FROM generate_series(1,15) n;
        INSERT INTO cuotas VALUES (16,1,16,'2026-01-14',100,'mora'),
            (17,1,17,'2026-01-16',100,'pendiente'), (18,1,18,'2026-01-15',100,'pagada');
        INSERT INTO pagos (cuota_id, monto) VALUES (1,50), (18,100);
    `);
    const resumen = await obtenerResumenPagos(7, '2026-01-15');
    assert.equal(resumen.cuotas_hoy, 15);
    assert.equal(resumen.por_cobrar_hoy, '1450');
    assert.equal(resumen.cuotas_pendientes, 17);
    assert.equal(resumen.cuotas_en_mora, 1);
    const sinCuotas = await obtenerResumenPagos(8, '2026-01-15');
    assert.equal(sinCuotas.cuotas_hoy, 0);
    assert.equal(sinCuotas.por_cobrar_hoy, '0');
    const filas = await listarCuotasPendientes(7, '2026-01-15');
    assert.deepEqual(filas.map(q => q.cuota_id), Array.from({ length: 17 }, (_, i) => i + 1));
    assert.deepEqual(filas.filter(q => q.vence_hoy), filas.slice(0, 15));
    assert.equal((await listarCuotasPendientes(7, '2026-01-16'))[0].cuota_id, 17);
    assert.deepEqual(await listarCuotasPendientes(8, '2026-01-15'), []);
});

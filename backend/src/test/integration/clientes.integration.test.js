const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const pool = require('../../db/pool');
const { cambiarEstadoClienteService, crearClienteService, actualizarClienteService } = require('../../services/clientesService');

test('Clientes y dirección principal en una sola transacción', async t => {
    const db = new PGlite();
    t.after(() => db.close());
    t.mock.method(pool, 'connect', async () => ({
        query: db.query.bind(db), release() {}
    }));
    await db.exec(`
        CREATE TABLE usuarios (id int PRIMARY KEY, nombre text, rol text, activo boolean);
        CREATE TABLE rutas (id int PRIMARY KEY, cobrador_id int, activa boolean, id_ciudad int);
        CREATE TABLE clientes (id serial PRIMARY KEY, nombre text, documento text UNIQUE,
            activo boolean default true, actualizado_en timestamp, telefono text, ruta_id int REFERENCES rutas, creado_por int REFERENCES usuarios);
        CREATE TABLE creditos (cliente_id int, estado text);
        CREATE TABLE direcciones (id serial PRIMARY KEY, cliente_id int REFERENCES clientes,
            ciudad_id int, direccion text, referencia text, latitud numeric, longitud numeric, principal boolean);
        INSERT INTO usuarios VALUES (1,'A','cobrador',true),(2,'B','cobrador',true);
        INSERT INTO rutas VALUES (1,1,true,7),(2,1,false,8);
    `);
    const datos = { nombre: ' Ana ', documento: '001', direccion: { direccion: 'Calle 1' } };
    const crear = (cambios = {}) => crearClienteService({
        usuarioId: 1, datos: { ...datos, ruta_id: 1, ...cambios }
    });
    const cliente = await crear();
    const editar = (usuarioId, cambios = {}) => actualizarClienteService({
        id: cliente.id, usuarioId, datos: { ...datos, ...cambios }
    });
    await t.test('conserva el documento y toma la ciudad de la ruta', () => {
        assert.equal(cliente.nombre, 'Ana');
        assert.equal(cliente.documento, '001');
        assert.equal(cliente.direccion.ciudad_id, 7);
    });
    await t.test('rechaza duplicados, rutas inactivas y ciudades incompatibles', async () => {
        await assert.rejects(crear(), { code: '23505' });
        await assert.rejects(crear({ ruta_id: 2 }), /inactiva/);
        await assert.rejects(crear({ direccion: { ...datos.direccion, ciudad_id: 9 } }), /ciudad/);
    });
    await t.test('protege la ruta y permite editar al cobrador asignado', async () => {
        await assert.rejects(editar(2), { status: 404 });
        await assert.rejects(editar(1, { ruta_id: 2 }), { status: 400 });
        const editado = await editar(1, { direccion: { direccion: 'Calle 2' } });
        assert.equal(editado.direccion.direccion, 'Calle 2');
    });
    await t.test('revierte alta y edición si falla la escritura de dirección', async () => {
        await db.exec("ALTER TABLE direcciones ADD CHECK (direccion <> 'Fallo')");
        const direccion = { direccion: 'Fallo' };
        await assert.rejects(crear({ documento: '002', direccion }), { code: '23514' });
        await assert.rejects(editar(1, { nombre: 'Cambio', direccion }), { code: '23514' });
        assert.deepEqual((await db.query('SELECT nombre FROM clientes')).rows, [{ nombre: 'Ana' }]);
    });
    await t.test('solo el administrador cambia el estado del documento confirmado', async () => {
        await db.exec("INSERT INTO usuarios VALUES (3,'Admin','admin',true)");
        const otro = await crear({ documento: '003' });
        const cambiar = (activo, usuarioId = 3, documento = '001') =>
            cambiarEstadoClienteService({ id: cliente.id, activo, usuarioId, documento });
        await assert.rejects(cambiar(false, 1), { status: 403 });
        await assert.rejects(cambiar(false, 3, '003'), { status: 409 });
        await assert.rejects(cambiar('false'), { status: 400 });
        assert.equal((await cambiar(false)).activo, false);
        await assert.rejects(editar(1), { status: 409 });
        assert.equal((await db.query('SELECT activo FROM clientes WHERE id=$1', [otro.id])).rows[0].activo, true);
        assert.equal((await cambiar(true)).activo, true);
        await db.query("INSERT INTO creditos VALUES ($1,'activo')", [cliente.id]);
        await assert.rejects(cambiar(false), { status: 409 });
        await db.exec("UPDATE creditos SET estado='mora'");
        await assert.rejects(cambiar(false), { status: 409 });
        await db.exec("UPDATE creditos SET estado='pagado'");
        assert.equal((await cambiar(false)).activo, false);
    });
});

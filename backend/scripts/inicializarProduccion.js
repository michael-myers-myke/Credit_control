const fs = require('node:fs');
const path = require('node:path');
const { opcionesServidor, enProduccion } = require('../src/produccion');

async function iniciar() {
    if (!enProduccion()) throw new Error('Se requiere el entorno de producción');
    opcionesServidor();
    const sql = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
    const tablas = [...sql.matchAll(/^CREATE TABLE public\.(\w+) /gm)].map(m => m[1]);
    if (tablas.length !== 13) throw new Error('Revisa la versión del esquema inicial');
    const pool = require('../src/db/pool');
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        await db.query("SELECT pg_advisory_xact_lock(hashtext('credit-control-init'))");
        const { rows } = await db.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
        if (!rows.length) {
            await db.query(sql);
        } else if (rows.length !== tablas.length || rows.some(r => !tablas.includes(r.tablename))) {
            throw new Error('Base incompatible o de pruebas. Revisa las tablas antes de desplegar.');
        }
        await db.query('COMMIT');
        console.log(rows.length ? 'Tablas existentes. Sin cambios.' : 'Esquema inicial creado.');
    } catch (error) {
        await db.query('ROLLBACK');
        throw error;
    } finally {
        db.release();
        await pool.end();
    }
}

iniciar().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});

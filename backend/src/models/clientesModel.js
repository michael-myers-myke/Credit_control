const pool = require('../db/pool');


const crearCliente = async (datos) => {
    const { nombre, documento, telefono, rutaId, creadoPor, direccion } = datos;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const response = await client.query(
            `INSERT INTO clientes (nombre, documento, telefono, ruta_id, creado_por)
            VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [nombre, documento, telefono, rutaId, creadoPor]
        );

        const cliente = response.rows[0];


        const direccionResponse = await client.query(
            `INSERT INTO direcciones (cliente_id, ciudad_id, direccion, referencia, latitud, longitud, principal)
            VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *`,
            [cliente.id, direccion.ciudad_id, direccion.direccion, direccion.referencia, direccion.latitud, direccion.longitud]
        );

        await client.query('COMMIT');

        return { ...cliente, direccion: direccionResponse.rows[0] };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};




// ADMIN: todos los clientes
const listarClientes = async () => {
    const result = await pool.query(
        `SELECT cl.id, cl.nombre, cl.documento, cl.telefono,
                r.id AS ruta_id, r.nombre AS ruta,
                d.direccion, ci.nombre AS ciudad
         FROM clientes cl
         JOIN rutas r             ON r.id = cl.ruta_id
         LEFT JOIN direcciones d  ON d.cliente_id = cl.id AND d.principal = true
         LEFT JOIN ciudades ci    ON ci.id = d.ciudad_id
         ORDER BY cl.id`
    );
    return result.rows;
};

// COBRADOR: solo clientes de SUS rutas
const listarClientesPorCobrador = async (cobradorId) => {
    const result = await pool.query(
        `SELECT cl.id, cl.nombre, cl.documento, cl.telefono,
                r.id AS ruta_id, r.nombre AS ruta,
                d.direccion, ci.nombre AS ciudad
         FROM clientes cl
         JOIN rutas r             ON r.id = cl.ruta_id
         LEFT JOIN direcciones d  ON d.cliente_id = cl.id AND d.principal = true
         LEFT JOIN ciudades ci    ON ci.id = d.ciudad_id
         WHERE r.cobrador_id = $1
         ORDER BY cl.id`,
        [cobradorId]
    );
    return result.rows;
};


// ADMIN: un cliente por id
const obtenerClientePorId = async (id) => {
    const result = await pool.query(
        `SELECT cl.id, cl.nombre, cl.documento, cl.telefono,
                r.id AS ruta_id, r.nombre AS ruta,
                d.direccion, d.latitud, d.longitud, ci.nombre AS ciudad
         FROM clientes cl
         JOIN rutas r             ON r.id = cl.ruta_id
         LEFT JOIN direcciones d  ON d.cliente_id = cl.id AND d.principal = true
         LEFT JOIN ciudades ci    ON ci.id = d.ciudad_id
         WHERE cl.id = $1`,
        [id]
    );
    return result.rows[0];
};


// COBRADOR: un cliente por id, SOLO si es de una de sus rutas
const obtenerClientePorIdYCobrador = async (id, cobradorId) => {
    const result = await pool.query(
        `SELECT cl.id, cl.nombre, cl.documento, cl.telefono,
                r.id AS ruta_id, r.nombre AS ruta,
                d.direccion, d.latitud, d.longitud, ci.nombre AS ciudad
         FROM clientes cl
         JOIN rutas r             ON r.id = cl.ruta_id
         LEFT JOIN direcciones d  ON d.cliente_id = cl.id AND d.principal = true
         LEFT JOIN ciudades ci    ON ci.id = d.ciudad_id
         WHERE cl.id = $1 AND r.cobrador_id = $2`,
        [id, cobradorId]
    );
    return result.rows[0];
};

module.exports = {
    crearCliente,
    listarClientes,
    listarClientesPorCobrador,
    obtenerClientePorId,
    obtenerClientePorIdYCobrador,
};
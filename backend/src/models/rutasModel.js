
const pool = require('../db/pool');


// Consulta base reutilizable
const SELECT_RUTAS = `
    SELECT
        r.id,
        r.nombre,
        r.id_ciudad,
        c.nombre AS ciudad,
        c.pais,
        r.cobrador_id,
        u.nombre AS cobrador,
        r.activa,
        r.creado_en
    FROM rutas r
    INNER JOIN ciudades c
        ON r.id_ciudad = c.id
    INNER JOIN usuarios u
        ON r.cobrador_id = u.id
`;


// Crear una ruta
const crearRuta = async (
    nombre,
    id_ciudad,
    cobrador_id,
    client = pool
) => {

    const response = await client.query(
        `INSERT INTO rutas (
            nombre,
            id_ciudad,
            cobrador_id
        )
        VALUES ($1, $2, $3)
        RETURNING *`,
        [nombre, id_ciudad, cobrador_id]
    );

    return response.rows[0];

};


// Listar rutas
const listarRutas = async (
    cobradorId = null,
    client = pool
) => {

    const params = [];

    let query = SELECT_RUTAS;

    if (cobradorId !== null) {

        params.push(cobradorId);

        query += ' WHERE r.cobrador_id = $1';

    }

    query += ' ORDER BY r.id';

    const response = await client.query(
        query,
        params
    );

    return response.rows;

};


// Consultar una ruta por ID
const listarRutasPorId = async (
    id,
    cobradorId = null,
    client = pool
) => {

    const params = [id];

    let query = `
        ${SELECT_RUTAS}
        WHERE r.id = $1
    `;

    if (cobradorId !== null) {

        params.push(cobradorId);

        query += ' AND r.cobrador_id = $2';

    }

    const response = await client.query(
        query,
        params
    );

    return response.rows[0];

};


// Actualizar nombre y cobrador
const actualizarRuta = async (
    id,
    nombre,
    cobrador_id,
    client = pool
) => {

    const response = await client.query(
        `UPDATE rutas
         SET nombre = $1,
             cobrador_id = $2
         WHERE id = $3
         RETURNING *`,
        [nombre, cobrador_id, id]
    );

    return response.rows[0];

};


// Activar o desactivar una ruta
const cambiarEstadoRuta = async (
    id,
    activa,
    client = pool
) => {

    const response = await client.query(
        `UPDATE rutas
         SET activa = $1
         WHERE id = $2
         RETURNING *`,
        [activa, id]
    );

    return response.rows[0];

};


// Verificar rutas activas de un cobrador
const tieneRutasActivas = async (
    cobradorId,
    client = pool
) => {

    const response = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM rutas
            WHERE cobrador_id = $1
              AND activa = TRUE
        ) AS tiene_rutas_activas`,
        [cobradorId]
    );

    return response.rows[0].tiene_rutas_activas;

};


// Obtener y bloquear una ruta durante una transacción
const obtenerRutaParaActualizar = async (
    id,
    client
) => {

    const response = await client.query(
        `SELECT *
         FROM rutas
         WHERE id = $1
         FOR UPDATE`,
        [id]
    );

    return response.rows[0];

};


module.exports = {
    crearRuta,
    listarRutas,
    listarRutasPorId,
    actualizarRuta,
    cambiarEstadoRuta,
    tieneRutasActivas,
    obtenerRutaParaActualizar
};

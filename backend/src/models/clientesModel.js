
const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');


// Consulta base reutilizable
const SELECT_CLIENTES = `
    SELECT
        cl.id,
        cl.activo,
        cl.nombre,
        cl.documento,
        cl.telefono,
        r.id AS ruta_id,
        r.nombre AS ruta,
        r.activa AS ruta_activa,
        d.id AS direccion_id,
        d.direccion,
        d.ciudad_id,
        ci.nombre AS ciudad
    FROM clientes cl
    JOIN rutas r
        ON r.id = cl.ruta_id
    LEFT JOIN direcciones d
        ON d.cliente_id = cl.id
        AND d.principal = true
    LEFT JOIN ciudades ci
        ON ci.id = d.ciudad_id
`;


// Consulta detallada reutilizable
const SELECT_CLIENTE_DETALLE = `
    SELECT
        cl.id,
        cl.nombre,
        cl.documento,
        cl.telefono,
        cl.creado_por,
        cl.creado_en,
        cl.actualizado_en,
        r.id AS ruta_id,
        r.nombre AS ruta,
        r.activa AS ruta_activa,
        d.id AS direccion_id,
        d.ciudad_id,
        d.direccion,
        d.referencia,
        d.latitud,
        d.longitud,
        ci.nombre AS ciudad
    FROM clientes cl
    JOIN rutas r
        ON r.id = cl.ruta_id
    LEFT JOIN direcciones d
        ON d.cliente_id = cl.id
        AND d.principal = true
    LEFT JOIN ciudades ci
        ON ci.id = d.ciudad_id
`;


// Crear cliente y dirección
const crearCliente = async (datos, client) => {

    const {
        nombre,
        documento,
        telefono,
        rutaId,
        creadoPor,
        direccion
    } = datos;

    const response = await client.query(
        `INSERT INTO clientes (
            nombre,
            documento,
            telefono,
            ruta_id,
            creado_por
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [
            nombre,
            documento,
            telefono,
            rutaId,
            creadoPor
        ]
    );

    const cliente = response.rows[0];

    if (!cliente) {
        throw new ErrorNegocio(
            'No fue posible registrar el cliente',
            409
        );
    }

    const direccionResponse = await client.query(
        `INSERT INTO direcciones (
            cliente_id,
            ciudad_id,
            direccion,
            referencia,
            latitud,
            longitud,
            principal
        )
        VALUES ($1, $2, $3, $4, $5, $6, true)
        RETURNING *`,
        [
            cliente.id,
            direccion.ciudad_id,
            direccion.direccion,
            direccion.referencia,
            direccion.latitud,
            direccion.longitud
        ]
    );

    const direccionGuardada = direccionResponse.rows[0];

    if (!direccionGuardada) {
        throw new ErrorNegocio(
            'No fue posible registrar la dirección',
            409
        );
    }

    return {
        ...cliente,
        direccion: direccionGuardada
    };

};


// ADMIN: listar todos los clientes
const listarClientes = async () => {

    const result = await pool.query(
        `${SELECT_CLIENTES}
         ORDER BY cl.id`
    );

    return result.rows;

};


// COBRADOR: listar clientes de sus rutas
const listarClientesPorCobrador = async (cobradorId) => {

    const result = await pool.query(
        `${SELECT_CLIENTES}
         WHERE r.cobrador_id = $1 AND cl.activo
         ORDER BY cl.id`,
        [cobradorId]
    );

    return result.rows;

};


// ADMIN: obtener cliente por ID
const obtenerClientePorId = async (id) => {

    const result = await pool.query(
        `${SELECT_CLIENTE_DETALLE}
         WHERE cl.id = $1`,
        [id]
    );

    return result.rows[0];

};


// COBRADOR: obtener cliente de sus rutas
const obtenerClientePorIdYCobrador = async (
    id,
    cobradorId
) => {

    const result = await pool.query(
        `${SELECT_CLIENTE_DETALLE}
         WHERE cl.id = $1
         AND r.cobrador_id = $2`,
        [id, cobradorId]
    );

    return result.rows[0];

};


// Obtener contexto inicial sin bloquear el cliente
const obtenerContextoCliente = async (id, client) => {

    const result = await client.query(
        `SELECT
            id,
            ruta_id
         FROM clientes
         WHERE id = $1`,
        [id]
    );

    return result.rows[0];

};


// Bloquear cliente durante la transacción
const obtenerClienteParaActualizar = async (
    id,
    client
) => {

    const result = await client.query(
        `SELECT *
         FROM clientes
         WHERE id = $1
         FOR UPDATE`,
        [id]
    );

    return result.rows[0];

};


// Bloquear dirección principal
const obtenerDireccionPrincipalParaActualizar = async (
    clienteId,
    client
) => {

    const result = await client.query(
        `SELECT *
         FROM direcciones
         WHERE cliente_id = $1
         AND principal = true
         FOR UPDATE`,
        [clienteId]
    );

    return result.rows[0];

};


// Actualizar información personal
const actualizarCliente = async (
    id,
    datos,
    client
) => {

    const {
        nombre,
        documento,
        telefono
    } = datos;

    const result = await client.query(
        `UPDATE clientes
         SET nombre = $1,
             documento = $2,
             telefono = $3
         WHERE id = $4
         RETURNING *`,
        [
            nombre,
            documento,
            telefono,
            id
        ]
    );

    return result.rows[0];

};


// Actualizar dirección principal
const actualizarDireccionPrincipal = async (
    direccionId,
    clienteId,
    datos,
    client
) => {

    const {
        ciudad_id,
        direccion,
        referencia,
        latitud,
        longitud
    } = datos;

    const result = await client.query(
        `UPDATE direcciones
         SET ciudad_id = $1,
             direccion = $2,
             referencia = $3,
             latitud = $4,
             longitud = $5
         WHERE id = $6
         AND cliente_id = $7
         AND principal = true
         RETURNING *`,
        [
            ciudad_id,
            direccion,
            referencia,
            latitud,
            longitud,
            direccionId,
            clienteId
        ]
    );

    return result.rows[0];

};


// El servicio ya tiene bloqueada la fila del cliente.
const cambiarEstadoCliente = async (id, activo, client) => {
    const result = await client.query(
        `UPDATE clientes SET activo = $2, actualizado_en = NOW()
         WHERE id = $1 AND ($2 OR NOT EXISTS (
             SELECT 1 FROM creditos
             WHERE cliente_id = $1 AND estado IN ('activo', 'mora')
         ))
         RETURNING id, activo`,
        [id, activo]
    );
    return result.rows[0];
};

module.exports = {
    cambiarEstadoCliente,
    crearCliente,
    listarClientes,
    listarClientesPorCobrador,
    obtenerClientePorId,
    obtenerClientePorIdYCobrador,
    obtenerContextoCliente,
    obtenerClienteParaActualizar,
    obtenerDireccionPrincipalParaActualizar,
    actualizarCliente,
    actualizarDireccionPrincipal
};

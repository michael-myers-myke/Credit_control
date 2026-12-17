const pool = require('../db/pool');


const CAMPOS_OPERACION = `
    id,
    usuario_id,
    idempotency_key,
    ruta_id,
    descripcion,
    monto::text AS monto,
    categoria,

    TO_CHAR(
        fecha_operacion,
        'YYYY-MM-DD'
    ) AS fecha_operacion,

    estado,
    gasto_id,
    codigo_rechazo,
    resuelto_por,
    motivo_resolucion,
    creado_en,
    resuelto_en
`;


const obtenerOperacion = async (
    usuarioId,
    idempotencyKey,
    client = pool
) => {

    const resultado = await client.query(`
        SELECT ${CAMPOS_OPERACION}
        FROM gastos_operaciones
        WHERE usuario_id = $1
            AND idempotency_key = $2
    `, [
        usuarioId,
        idempotencyKey
    ]);

    return resultado.rows[0] ?? null;
};


const crearOperacion = async ({
    usuarioId,
    idempotencyKey,
    rutaId,
    descripcion,
    monto,
    categoria,
    fechaOperacion
}, client) => {

    const resultado = await client.query(`
        INSERT INTO gastos_operaciones (
            usuario_id,
            idempotency_key,
            ruta_id,
            descripcion,
            monto,
            categoria,
            fecha_operacion
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)

        RETURNING ${CAMPOS_OPERACION}
    `, [
        usuarioId,
        idempotencyKey,
        rutaId,
        descripcion,
        monto,
        categoria,
        fechaOperacion
    ]);

    return resultado.rows[0];
};


const marcarRegistrada = async (
    operacionId,
    gastoId,
    client
) => {

    const resultado = await client.query(`
        UPDATE gastos_operaciones
        SET
            estado = 'registrada',
            gasto_id = $2
        WHERE id = $1
            AND estado = 'pendiente'

        RETURNING ${CAMPOS_OPERACION}
    `, [
        operacionId,
        gastoId
    ]);

    return resultado.rows[0] ?? null;
};


const marcarRechazada = async (
    operacionId,
    codigo,
    client
) => {

    const resultado = await client.query(`
        UPDATE gastos_operaciones
        SET
            estado = 'rechazada',
            codigo_rechazo = $2
        WHERE id = $1
            AND estado = 'pendiente'

        RETURNING ${CAMPOS_OPERACION}
    `, [
        operacionId,
        codigo
    ]);

    return resultado.rows[0] ?? null;
};


const marcarDescartada = async ({
    operacionId,
    administradorId,
    motivo
}, client) => {

    const resultado = await client.query(`
        UPDATE gastos_operaciones
        SET
            estado = 'descartada',
            resuelto_por = $2,
            motivo_resolucion = $3,
            resuelto_en = NOW()
        WHERE id = $1
            AND estado IN (
                'pendiente',
                'rechazada'
            )

        RETURNING ${CAMPOS_OPERACION}
    `, [
        operacionId,
        administradorId,
        motivo
    ]);

    return resultado.rows[0] ?? null;
};


const listarOperacionesRevision = async () => {

    const resultado = await pool.query(`
        SELECT
            o.*,

            o.monto::text AS monto,

            TO_CHAR(
                o.fecha_operacion,
                'YYYY-MM-DD'
            ) AS fecha_operacion,

            u.nombre AS usuario,
            r.nombre AS ruta

        FROM gastos_operaciones o

        JOIN usuarios u
            ON u.id = o.usuario_id

        JOIN rutas r
            ON r.id = o.ruta_id

        WHERE o.estado IN (
            'pendiente',
            'rechazada'
        )

        ORDER BY o.creado_en ASC, o.id ASC

        LIMIT 100
    `);

    return resultado.rows;
};


module.exports = {
    obtenerOperacion,
    crearOperacion,
    marcarRegistrada,
    marcarRechazada,
    marcarDescartada,
    listarOperacionesRevision
};
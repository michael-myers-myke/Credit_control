const pool = require('../db/pool');


const CAMPOS_GASTO = `
    id,
    ruta_id,
    usuario_id,
    descripcion,
    monto::text AS monto,
    categoria,
    TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
    creado_en,
    idempotency_key,
    estado,
    anulado_por,
    anulado_en,
    motivo_anulacion
`;


const crearGasto = async ({
    rutaId,
    usuarioId,
    descripcion,
    monto,
    categoria,
    fecha,
    idempotencyKey
}, client) => {

    const resultado = await client.query(`
        INSERT INTO gastos (
            ruta_id,
            usuario_id,
            descripcion,
            monto,
            categoria,
            fecha,
            idempotency_key
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)

        RETURNING ${CAMPOS_GASTO}
    `, [
        rutaId,
        usuarioId,
        descripcion,
        monto,
        categoria,
        fecha,
        idempotencyKey
    ]);

    return resultado.rows[0];
};


const obtenerGastoPorId = async (
    gastoId,
    client = pool
) => {

    const resultado = await client.query(`
        SELECT ${CAMPOS_GASTO}
        FROM gastos
        WHERE id = $1
    `, [gastoId]);

    return resultado.rows[0] ?? null;
};


const bloquearGasto = async (
    gastoId,
    client
) => {

    const resultado = await client.query(`
        SELECT ${CAMPOS_GASTO}
        FROM gastos
        WHERE id = $1
        FOR UPDATE
    `, [gastoId]);

    return resultado.rows[0] ?? null;
};


const anularGasto = async ({
    gastoId,
    administradorId,
    motivo
}, client) => {

    const resultado = await client.query(`
        UPDATE gastos
        SET
            estado = 'anulado',
            anulado_por = $2,
            anulado_en = NOW(),
            motivo_anulacion = $3
        WHERE id = $1
            AND estado = 'vigente'

        RETURNING ${CAMPOS_GASTO}
    `, [
        gastoId,
        administradorId,
        motivo
    ]);

    return resultado.rows[0] ?? null;
};


const listarGastos = async ({
    cobradorId = null,
    rutaId = null,
    fecha = null,
    estado = null,
    categoria = null
}) => {

    const resultado = await pool.query(`
        SELECT
            g.id,
            g.descripcion,
            g.monto::text AS monto,
            g.categoria,

            TO_CHAR(
                g.fecha,
                'YYYY-MM-DD'
            ) AS fecha,

            g.creado_en,
            g.estado,
            g.usuario_id,
            g.anulado_por,
            g.anulado_en,
            g.motivo_anulacion,

            r.id AS ruta_id,
            r.nombre AS ruta,
            r.activa AS ruta_activa,

            u.nombre AS registrado_por,
            a.nombre AS nombre_anulado_por

        FROM gastos g

        JOIN rutas r
            ON r.id = g.ruta_id

        JOIN usuarios u
            ON u.id = g.usuario_id

        LEFT JOIN usuarios a
            ON a.id = g.anulado_por

        WHERE (
            $1::int IS NULL
            OR r.cobrador_id = $1
        )
        AND (
            $2::int IS NULL
            OR g.ruta_id = $2
        )
        AND (
            $3::date IS NULL
            OR g.fecha = $3
        )
        AND (
            $4::text IS NULL
            OR g.estado = $4
        )
        AND (
            $5::text IS NULL
            OR LOWER(BTRIM(g.categoria)) = LOWER($5)
        )

        ORDER BY g.fecha DESC, g.id DESC
    `, [
        cobradorId,
        rutaId,
        fecha,
        estado,
        categoria
    ]);

    return resultado.rows;
};


module.exports = {
    crearGasto,
    obtenerGastoPorId,
    bloquearGasto,
    anularGasto,
    listarGastos
};
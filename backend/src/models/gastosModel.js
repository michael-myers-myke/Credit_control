
const pool = require('../db/pool');


const crearGasto = async (
    {
        rutaId,
        usuarioId,
        descripcion,
        monto,
        categoria,
        fecha
    },
    client
) => {

    const result = await client.query(
        `INSERT INTO gastos (
            ruta_id,
            usuario_id,
            descripcion,
            monto,
            categoria,
            fecha
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
            id,
            ruta_id,
            usuario_id,
            descripcion,
            monto,
            categoria,
            TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha`,
        [
            rutaId,
            usuarioId,
            descripcion,
            monto,
            categoria || null,
            fecha
        ]
    );

    return result.rows[0];
};


// cobradorId = null → admin ve todo.
// rutaId y fecha son filtros opcionales (null = sin filtro)
const listarGastos = async ({ cobradorId, rutaId, fecha }) => {
    const result = await pool.query(
        `SELECT g.id, g.descripcion, g.monto, g.categoria,
                TO_CHAR(g.fecha, 'YYYY-MM-DD') AS fecha,
                r.id AS ruta_id, r.nombre AS ruta,
                u.nombre AS registrado_por
         FROM gastos g
         JOIN rutas r    ON r.id = g.ruta_id
         JOIN usuarios u ON u.id = g.usuario_id
         WHERE ($1::int  IS NULL OR r.cobrador_id = $1)
           AND ($2::int  IS NULL OR g.ruta_id = $2)
           AND ($3::date IS NULL OR g.fecha = $3)
         ORDER BY g.fecha DESC, g.id DESC`,
        [cobradorId, rutaId, fecha]
    );
    return result.rows;
};


module.exports = { crearGasto, listarGastos };
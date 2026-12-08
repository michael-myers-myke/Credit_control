const pool = require('../db/pool');

const crearMovimiento = async ({rutaId, tipo, monto, descripcion, usuarioId, fecha}) => {
    const result = await pool.query(
        `INSERT INTO caja_movimientos (ruta_id, tipo, monto, descripcion, usuario_id, fecha)
        VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [rutaId, tipo, monto, descripcion || null, usuarioId, fecha]
    );

    return result.rows[0];
};


const listarMovimientos = async ({ cobradorId, rutaId, fecha }) => {
    const result = await pool.query(
        `SELECT m.id, m.tipo, m.monto, m.descripcion,
                TO_CHAR(m.fecha, 'YYYY-MM-DD') AS fecha,
                r.id AS ruta_id, r.nombre AS ruta,
                u.nombre AS registrado_por
         FROM caja_movimientos m
         JOIN rutas r    ON r.id = m.ruta_id
         JOIN usuarios u ON u.id = m.usuario_id
         WHERE ($1::int  IS NULL OR r.cobrador_id = $1)
           AND ($2::int  IS NULL OR m.ruta_id = $2)
           AND ($3::date IS NULL OR m.fecha = $3)
         ORDER BY m.fecha DESC, m.id DESC`,
        [cobradorId, rutaId, fecha]
    );
    return result.rows;
};



// Caja de UNA ruta a una fecha: acumulado hasta esa fecha + desglose del día
const calcularCaja = async (rutaId, fecha) => {
    const result = await pool.query(
        `SELECT
            -- ===== ACUMULADO hasta la fecha (da la caja) =====
            COALESCE((SELECT SUM(CASE WHEN tipo = 'retiro' THEN -monto ELSE monto END)
                      FROM caja_movimientos
                      WHERE ruta_id = $1 AND fecha <= $2), 0) AS movimientos,

            COALESCE((SELECT SUM(monto) FROM pagos
                      WHERE ruta_id = $1
                        AND (fecha_pago AT TIME ZONE 'America/Bogota')::date <= $2), 0) AS cobrado_acum,

            COALESCE((SELECT SUM(monto) FROM creditos
                      WHERE ruta_id = $1 AND estado <> 'cancelado'
                        AND fecha_desembolso <= $2), 0) AS prestado_acum,

            COALESCE((SELECT SUM(monto) FROM gastos
                      WHERE ruta_id = $1 AND fecha <= $2), 0) AS gastos_acum,

            -- ===== SOLO DEL DÍA =====
            COALESCE((SELECT SUM(monto) FROM pagos
                      WHERE ruta_id = $1
                        AND (fecha_pago AT TIME ZONE 'America/Bogota')::date = $2), 0) AS cobrado_dia,

            COALESCE((SELECT SUM(monto) FROM creditos
                      WHERE ruta_id = $1 AND estado <> 'cancelado'
                        AND fecha_desembolso = $2), 0) AS prestado_dia,

            COALESCE((SELECT SUM(monto) FROM gastos
                      WHERE ruta_id = $1 AND fecha = $2), 0) AS gastos_dia`,
        [rutaId, fecha]
    );
    return result.rows[0];
};

module.exports = { crearMovimiento, listarMovimientos, calcularCaja };  
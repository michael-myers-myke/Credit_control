const pool = require('../db/pool');

// ¿Está cerrado ese día para esa ruta? Lo usarán pagos, créditos, gastos y caja.
// "client" es opcional: dentro de una transacción pasas el client; fuera, usa el pool
const diaCerrado = async (rutaId, fecha, client = pool) => {
    const result = await client.query(
        `SELECT 1 FROM cierres_dia
         WHERE ruta_id = $1 AND fecha = $2 AND reabierto_en IS NULL`,
        [rutaId, fecha]
    );
    return result.rows.length > 0;
};


const crearCierre = async (
    {
        rutaId,
        fecha,
        cajaFinal,
        totalCobrado,
        totalPrestado,
        totalGastos,
        cerradoPor
    },
    client
) => {

    const result = await client.query(
        `INSERT INTO cierres_dia (
            ruta_id,
            fecha,
            caja_final,
            total_cobrado,
            total_prestado,
            total_gastos,
            cerrado_por
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
            id,
            ruta_id,
            TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
            caja_final,
            total_cobrado,
            total_prestado,
            total_gastos,
            cerrado_por,
            cerrado_en`,
        [
            rutaId,
            fecha,
            cajaFinal,
            totalCobrado,
            totalPrestado,
            totalGastos,
            cerradoPor
        ]
    );

    return result.rows[0];

};


// Marca el cierre VIGENTE como reabierto (no borra: queda auditado)
const reabrirCierre = async (
    {
        rutaId,
        fecha,
        reabiertoPor
    },
    client
) => {

    const result = await client.query(
        `UPDATE cierres_dia
         SET reabierto_por = $3,
             reabierto_en = NOW()
         WHERE ruta_id = $1
           AND fecha = $2
           AND reabierto_en IS NULL
         RETURNING
            id,
            ruta_id,
            TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
            reabierto_por,
            reabierto_en`,
        [
            rutaId,
            fecha,
            reabiertoPor
        ]
    );

    return result.rows[0];

};

// cobradorId = null → admin. Filtros opcionales: ruta, fecha, y si incluir reabiertos
const listarCierres = async ({ cobradorId, rutaId, fecha }) => {
    const result = await pool.query(
        `SELECT c.id, c.caja_final, c.total_cobrado, c.total_prestado, c.total_gastos,
                TO_CHAR(c.fecha, 'YYYY-MM-DD') AS fecha,
                c.cerrado_en, c.reabierto_en,
                r.id AS ruta_id, r.nombre AS ruta,
                u.nombre AS cerrado_por
         FROM cierres_dia c
         JOIN rutas r    ON r.id = c.ruta_id
         JOIN usuarios u ON u.id = c.cerrado_por
         WHERE ($1::int  IS NULL OR r.cobrador_id = $1)
           AND ($2::int  IS NULL OR c.ruta_id = $2)
           AND ($3::date IS NULL OR c.fecha = $3)
         ORDER BY c.fecha DESC, c.id DESC`,
        [cobradorId, rutaId, fecha]
    );
    return result.rows;
};



const existenCierresDesdeFecha = async (
    rutaId,
    fecha,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM cierres_dia
            WHERE ruta_id = $1
                AND fecha >= $2::date
                AND reabierto_en IS NULL
        ) AS existen_cierres`,
        [rutaId, fecha]
    );

    return result.rows[0].existen_cierres;

};



const existenCierresPosteriores = async (
    rutaId,
    fecha,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM cierres_dia
            WHERE ruta_id = $1
              AND fecha > $2::date
              AND reabierto_en IS NULL
        ) AS existen_cierres`,
        [rutaId, fecha]
    );

    return result.rows[0].existen_cierres;

};


const listarFechasSinCierre = async (
    rutaId,
    client = pool
) => {

    const result = await client.query(
        `WITH fechas_operativas AS (

            SELECT fecha_desembolso AS fecha
            FROM creditos
            WHERE ruta_id = $1
              AND NOT (
                  estado = 'cancelado'
                  AND tipo_cancelacion
                      IS NOT DISTINCT FROM 'error_registro'
              )

            UNION

            SELECT (
                fecha_pago AT TIME ZONE 'America/Bogota'
            )::date AS fecha
            FROM pagos
            WHERE ruta_id = $1

            UNION

            SELECT fecha
            FROM gastos
            WHERE ruta_id = $1

            UNION

            SELECT fecha
            FROM caja_movimientos
            WHERE ruta_id = $1

        )

        SELECT
            TO_CHAR(f.fecha, 'YYYY-MM-DD') AS fecha
        FROM fechas_operativas f
        WHERE NOT EXISTS (
            SELECT 1
            FROM cierres_dia c
            WHERE c.ruta_id = $1
              AND c.fecha = f.fecha
              AND c.reabierto_en IS NULL
        )
        ORDER BY f.fecha`,
        [rutaId]
    );

    return result.rows.map(row => row.fecha);

};



module.exports = {
    diaCerrado,
    crearCierre,
    reabrirCierre,
    listarCierres,
    existenCierresDesdeFecha,
    existenCierresPosteriores,
    listarFechasSinCierre
};
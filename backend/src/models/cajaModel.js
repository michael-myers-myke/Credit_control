const pool = require('../db/pool');


const existeBaseInicial = async (
    rutaId,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM caja_movimientos
            WHERE ruta_id = $1
              AND tipo = 'base_inicial'
        ) AS existe`,
        [rutaId]
    );

    return result.rows[0].existe;
};



const crearMovimiento = async (
    {
        rutaId,
        tipo,
        monto,
        descripcion,
        usuarioId,
        fecha
    },
    client
) => {

    const result = await client.query(
        `INSERT INTO caja_movimientos (
            ruta_id,
            tipo,
            monto,
            descripcion,
            usuario_id,
            fecha
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *`,
        [
            rutaId,
            tipo,
            monto,
            descripcion || null,
            usuarioId,
            fecha
        ]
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

const calcularCaja = async (
    rutaId,
    fecha,
    client = pool
) => {

    const result = await client.query(
        `SELECT

            -- MOVIMIENTOS ACUMULADOS
            COALESCE((
                SELECT SUM(
                    CASE
                        WHEN tipo = 'retiro' THEN -monto
                        ELSE monto
                    END
                )
                FROM caja_movimientos
                WHERE ruta_id = $1
                    AND fecha <= $2::date
            ), 0) AS movimientos,

            -- PAGOS ACUMULADOS
            COALESCE((
                SELECT SUM(monto)
                FROM pagos
                WHERE ruta_id = $1
                    AND fecha_pago < (
                        ($2::date + 1)::timestamp
                        AT TIME ZONE 'America/Bogota'
                    )
            ), 0) AS cobrado_acum,

            -- DESEMBOLSOS ACUMULADOS
            COALESCE((
                SELECT SUM(monto)
                FROM creditos
                WHERE ruta_id = $1
                    AND fecha_desembolso <= $2::date
                    AND NOT (
                        estado = 'cancelado'
                        AND tipo_cancelacion
                            IS NOT DISTINCT FROM 'error_registro'
                    )
            ), 0) AS prestado_acum,

            -- GASTOS ACUMULADOS
            COALESCE((
                SELECT SUM(monto)
                FROM gastos
                WHERE ruta_id = $1
                    AND fecha <= $2::date
                    AND estado = 'vigente'
            ), 0) AS gastos_acum,

            -- MOVIMIENTOS DEL DÍA
            COALESCE((
            SELECT SUM(
                CASE
                    WHEN tipo = 'retiro' THEN -monto
                    ELSE monto
                END
            )
            FROM caja_movimientos
            WHERE ruta_id = $1
                AND fecha = $2::date
        ), 0) AS movimientos_dia,

            -- PAGOS DEL DÍA
            COALESCE((
                SELECT SUM(monto)
                FROM pagos
                WHERE ruta_id = $1
                    AND fecha_pago >= (
                        $2::date::timestamp
                        AT TIME ZONE 'America/Bogota'
                    )
                    AND fecha_pago < (
                        ($2::date + 1)::timestamp
                        AT TIME ZONE 'America/Bogota'
                    )
            ), 0) AS cobrado_dia,

            -- DESEMBOLSOS DEL DÍA
            COALESCE((
                SELECT SUM(monto)
                FROM creditos
                WHERE ruta_id = $1
                    AND fecha_desembolso = $2::date
                    AND NOT (
                        estado = 'cancelado'
                        AND tipo_cancelacion
                            IS NOT DISTINCT FROM 'error_registro'
                    )
            ), 0) AS prestado_dia,

            -- GASTOS DEL DÍA
            COALESCE((
                SELECT SUM(monto)
                FROM gastos
                WHERE ruta_id = $1
                    AND fecha = $2::date
                    AND estado = 'vigente'
            ), 0) AS gastos_dia`,

        [rutaId, fecha]
    );

    return result.rows[0];

};


const obtenerDevolucionPorCredito = async (
    creditoId,
    client = pool
) => {

    const result = await client.query(
        `SELECT
            id,
            credito_id,
            ruta_id,
            monto,
            usuario_id,
            TO_CHAR(
                fecha,
                'YYYY-MM-DD'
            ) AS fecha
         FROM caja_movimientos
         WHERE credito_id = $1
            AND tipo = 'devolucion'`,
        [creditoId]
    );

    return result.rows[0];

};



const registrarDevolucionCredito = async (
    {
        creditoId,
        rutaId,
        monto,
        usuarioId,
        fecha,
        descripcion
    },
    client
) => {

    const result = await client.query(
        `INSERT INTO caja_movimientos (
            credito_id,
            ruta_id,
            tipo,
            monto,
            descripcion,
            usuario_id,
            fecha
        )
        VALUES (
            $1,
            $2,
            'devolucion',
            $3,
            $4,
            $5,
            $6
        )
        RETURNING
            id,
            credito_id,
            ruta_id,
            tipo,
            monto,
            descripcion,
            usuario_id,
            TO_CHAR(
                fecha,
                'YYYY-MM-DD'
            ) AS fecha,
            creado_en`,
        [
            creditoId,
            rutaId,
            monto,
            descripcion,
            usuarioId,
            fecha
        ]
    );

    return result.rows[0];

};



const obtenerSaldoMinimoDesdeFecha = async (
    rutaId,
    fechaDesde,
    fechaHasta,
    client = pool
) => {

    const result = await client.query(
        `WITH operaciones AS (

            -- Movimientos de caja
            SELECT
                fecha,
                CASE
                    WHEN tipo = 'retiro' THEN -monto
                    ELSE monto
                END AS importe
            FROM caja_movimientos
            WHERE ruta_id = $1
              AND fecha <= $3::date

            UNION ALL

            -- Pagos recibidos
            SELECT
                (
                    fecha_pago AT TIME ZONE 'America/Bogota'
                )::date AS fecha,
                monto AS importe
            FROM pagos
            WHERE ruta_id = $1
              AND fecha_pago < (
                  ($3::date + 1)::timestamp
                  AT TIME ZONE 'America/Bogota'
              )

            UNION ALL

            -- Desembolsos
            SELECT
                fecha_desembolso AS fecha,
                -monto AS importe
            FROM creditos
            WHERE ruta_id = $1
              AND fecha_desembolso <= $3::date
              AND NOT (
                  estado = 'cancelado'
                  AND tipo_cancelacion
                      IS NOT DISTINCT FROM 'error_registro'
              )

            UNION ALL

            -- Gastos vigentes
            SELECT
                fecha,
                -monto AS importe
            FROM gastos
            WHERE ruta_id = $1
            AND fecha <= $3::date
            AND estado = 'vigente'

        ),

        saldo_anterior AS (

            SELECT
                COALESCE(SUM(importe), 0) AS saldo
            FROM operaciones
            WHERE fecha < $2::date

        ),

        operaciones_diarias AS (

            SELECT
                fecha,
                SUM(importe) AS neto
            FROM operaciones
            WHERE fecha >= $2::date
            GROUP BY fecha

        ),

        fechas_evaluadas AS (

            SELECT fecha
            FROM operaciones_diarias

            UNION

            SELECT $2::date

            UNION

            SELECT $3::date

        ),

        saldos_acumulados AS (

            SELECT
                f.fecha,

                s.saldo + SUM(
                    COALESCE(o.neto, 0)
                ) OVER (
                    ORDER BY f.fecha
                    ROWS BETWEEN UNBOUNDED PRECEDING
                    AND CURRENT ROW
                ) AS saldo

            FROM fechas_evaluadas f

            CROSS JOIN saldo_anterior s

            LEFT JOIN operaciones_diarias o
                ON o.fecha = f.fecha

        )

        SELECT
            MIN(saldo) AS saldo_minimo
        FROM saldos_acumulados`,

        [
            rutaId,
            fechaDesde,
            fechaHasta
        ]
    );

    return result.rows[0].saldo_minimo;

};





module.exports = {
    crearMovimiento,
    listarMovimientos,
    calcularCaja,
    obtenerDevolucionPorCredito,
    registrarDevolucionCredito,
    existeBaseInicial,
    obtenerSaldoMinimoDesdeFecha
};  
const pool = require('../db/pool');



const obtenerSaldoCuota = async (client, cuotaId) => {
    const result = await client.query(
        `SELECT q.valor - COALESCE(SUM(p.monto), 0) AS saldo
        FROM cuotas q
        LEFT JOIN pagos p ON p.cuota_id = q.id
        WHERE q.id = $1
        GROUP BY q.id, q.valor`,
        [cuotaId]
    );
    return result.rows[0].saldo;
};


const insertarPago = async (
    client,
    {
        cuotaId,
        rutaId,
        cobradorId,
        monto,
        metodoPago,
        fechaPago,
        idempotencyKey
    }
) => {

    const result = await client.query(
        `INSERT INTO pagos (
            cuota_id,
            ruta_id,
            cobrador_id,
            monto,
            metodo_pago,
            fecha_pago,
            idempotency_key
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
            id,
            cuota_id,
            ruta_id,
            cobrador_id,
            monto::text AS monto,
            metodo_pago,
            fecha_pago`,
        [
            cuotaId,
            rutaId,
            cobradorId,
            monto,
            metodoPago,
            fechaPago,
            idempotencyKey
        ]
    );

    return result.rows[0];

};


const marcarCuotaPagada = async (client, cuotaId) => {

    const result = await client.query(
        `UPDATE cuotas
         SET estado = 'pagada'
         WHERE id = $1
           AND estado IN ('pendiente', 'mora')
         RETURNING id, estado`,
        [cuotaId]
    );

    return result.rows[0];
};

const contarCuotasNoPagadas = async (client, creditoId) => {
    const result = await client.query(
        `SELECT COUNT(*) AS  total FROM cuotas WHERE credito_id = $1 AND estado <> 'pagada'`,
        [creditoId]
    );
    return Number(result.rows[0].total);
};


const marcarCreditoPago = async (
    client,
    creditoId
) => {

    const result = await client.query(
        `UPDATE creditos
         SET estado = 'pagado',
             actualizado_en = NOW()
         WHERE id = $1
            AND estado IN ('activo', 'mora')
         RETURNING id, estado`,
        [creditoId]
    );

    return result.rows[0];

};


const COLUMNAS_PAGOS = `
    p.id,
    p.monto::text AS monto,
    p.metodo_pago,
    p.fecha_pago,
    p.cobrador_id,
    u.nombre AS cobrador,
    q.id AS cuota_id,
    q.numero_cuota,
    cr.id AS credito_id,
    cl.id AS cliente_id,
    cl.nombre AS cliente,
    cl.documento,
    r.id AS ruta_id,
    r.nombre AS ruta,
    r.activa AS ruta_activa,
    ci.id AS ciudad_id,
    ci.nombre AS ciudad
`;


const RELACIONES_PAGOS = `
    FROM pagos p
    JOIN cuotas q ON q.id = p.cuota_id
    JOIN creditos cr ON cr.id = q.credito_id
    JOIN clientes cl ON cl.id = cr.cliente_id
    JOIN rutas r ON r.id = p.ruta_id
    JOIN ciudades ci ON ci.id = r.id_ciudad
    JOIN usuarios u ON u.id = p.cobrador_id
`;


const listarPagos = async (cobradorId) => {

    const result = await pool.query(
        `SELECT ${COLUMNAS_PAGOS}
         ${RELACIONES_PAGOS}
         WHERE ($1::int IS NULL OR r.cobrador_id = $1)
         ORDER BY p.fecha_pago DESC, p.id DESC`,
        [cobradorId]
    );

    return result.rows;

};


const listarPagosPorCredito = async (
    creditoId,
    cobradorId
) => {

    const result = await pool.query(
        `SELECT ${COLUMNAS_PAGOS}
         ${RELACIONES_PAGOS}
         WHERE cr.id = $1
           AND ($2::int IS NULL OR r.cobrador_id = $2)
         ORDER BY p.fecha_pago ASC, p.id ASC`,
        [creditoId, cobradorId]
    );

    return result.rows;

};


const obtenerContextoCuota = async (
    cuotaId,
    client = pool
) => {

    const result = await client.query(
        `SELECT
            q.id AS cuota_id,
            q.credito_id,
            cr.ruta_id
         FROM cuotas q
         JOIN creditos cr
            ON cr.id = q.credito_id
         WHERE q.id = $1`,
        [cuotaId]
    );

    return result.rows[0];

};



const obtenerCuotaParaActualizar = async (
    cuotaId,
    client
) => {

    const result = await client.query(
        `SELECT
            id,
            credito_id,
            numero_cuota,
            valor,
            estado,
            fecha_vencimiento
         FROM cuotas
         WHERE id = $1
         FOR UPDATE`,
        [cuotaId]
    );

    return result.rows[0];

};


// Comprobar acceso al crédito
const existeCreditoAccesible = async (
    creditoId,
    cobradorId
) => {

    const result = await pool.query(
        `SELECT cr.id
         FROM creditos cr
         JOIN rutas r ON r.id = cr.ruta_id
         WHERE cr.id = $1
           AND ($2::int IS NULL OR r.cobrador_id = $2)`,
        [creditoId, cobradorId]
    );

    return result.rowCount > 0;

};


// Consulta base de cuotas exigibles
const CONSULTA_CUOTAS_PENDIENTES = `
    SELECT
        q.id AS cuota_id,
        cr.id AS credito_id,
        cl.id AS cliente_id,
        cl.nombre AS cliente,
        cl.documento,
        r.id AS ruta_id,
        r.nombre AS ruta,
        r.activa AS ruta_activa,
        ci.id AS ciudad_id,
        ci.nombre AS ciudad,
        q.numero_cuota,
        q.fecha_vencimiento,
        q.valor,
        COALESCE(abonos.total_pagado, 0) AS total_pagado,
        q.valor - COALESCE(abonos.total_pagado, 0)
            AS saldo_pendiente,
        q.estado,
        CASE
            WHEN q.fecha_vencimiento < $2::date
                THEN 'mora'
            ELSE 'pendiente'
        END AS estado_consulta
    FROM cuotas q
    JOIN creditos cr ON cr.id = q.credito_id
    JOIN clientes cl ON cl.id = cr.cliente_id
    JOIN rutas r ON r.id = cr.ruta_id
    JOIN ciudades ci ON ci.id = r.id_ciudad
    LEFT JOIN LATERAL (
        SELECT SUM(p.monto) AS total_pagado
        FROM pagos p
        WHERE p.cuota_id = q.id
    ) abonos ON TRUE
    WHERE cr.estado IN ('activo', 'mora')
      AND q.estado IN ('pendiente', 'mora')
      AND cr.fecha_desembolso <= $2::date
      AND q.valor > COALESCE(abonos.total_pagado, 0)
      AND ($1::int IS NULL OR r.cobrador_id = $1)
`;


// Listar cuotas pendientes
const listarCuotasPendientes = async (
    cobradorId,
    fechaOperacion
) => {

    const result = await pool.query(
        `WITH pendientes AS (
            ${CONSULTA_CUOTAS_PENDIENTES}
         )
         SELECT
            cuota_id,
            credito_id,
            cliente_id,
            cliente,
            documento,
            ruta_id,
            ruta,
            ruta_activa,
            ciudad_id,
            ciudad,
            numero_cuota,
            TO_CHAR(
                fecha_vencimiento,
                'YYYY-MM-DD'
            ) AS fecha_vencimiento,
            valor::text AS valor,
            total_pagado::numeric::text AS total_pagado,
            saldo_pendiente::text AS saldo_pendiente,
            estado,
            estado_consulta,
            fecha_vencimiento = $2::date AS vence_hoy
         FROM pendientes
         ORDER BY vence_hoy DESC NULLS LAST, pendientes.fecha_vencimiento ASC, cuota_id ASC`,
        [cobradorId, fechaOperacion]
    );

    return result.rows;

};


// Indicadores del módulo
const obtenerResumenPagos = async (
    cobradorId,
    fechaOperacion
) => {

    const result = await pool.query(
        `WITH pendientes AS (
            ${CONSULTA_CUOTAS_PENDIENTES}
         ),
         recaudo AS (
            SELECT
                COALESCE(SUM(p.monto), 0)::text
                    AS recaudado_hoy,
                COUNT(*)::int AS pagos_hoy
            FROM pagos p
            JOIN rutas r ON r.id = p.ruta_id
            WHERE (
                $1::int IS NULL
                OR r.cobrador_id = $1
            )
            AND p.fecha_pago >= (
                $2::date::timestamp
                AT TIME ZONE 'America/Bogota'
            )
            AND p.fecha_pago < (
                ($2::date + 1)::timestamp
                AT TIME ZONE 'America/Bogota'
            )
         )
         SELECT
            recaudo.recaudado_hoy,
            recaudo.pagos_hoy,
            totales.*
         FROM recaudo
         CROSS JOIN (
            SELECT COUNT(*)::int AS cuotas_pendientes,
                COUNT(*) FILTER (WHERE estado_consulta = 'mora')::int AS cuotas_en_mora,
                COUNT(*) FILTER (WHERE fecha_vencimiento = $2::date)::int AS cuotas_hoy,
                COALESCE(SUM(saldo_pendiente) FILTER (
                    WHERE fecha_vencimiento = $2::date
                ), 0)::text AS por_cobrar_hoy
            FROM pendientes
         ) AS totales`,
        [cobradorId, fechaOperacion]
    );

    return result.rows[0];

};


// Buscar operación por usuario y UUID
const obtenerPagoPorIdempotencia = async (
    cobradorId,
    idempotencyKey,
    client = pool
) => {

    const result = await client.query(
        `SELECT
            p.id,
            p.cuota_id,
            p.ruta_id,
            p.cobrador_id,
            p.monto::text AS monto,
            p.metodo_pago,
            p.fecha_pago
         FROM pagos p
         WHERE p.cobrador_id = $1
           AND p.idempotency_key = $2`,
        [cobradorId, idempotencyKey]
    );

    return result.rows[0] ?? null;

};


// Verificar operación con autorización
const verificarOperacionPago = async ({
    cobradorId,
    idempotencyKey
}) => {

    const result = await pool.query(
        `SELECT
            p.id,
            p.cuota_id,
            p.ruta_id,
            p.cobrador_id,
            p.monto::text AS monto,
            p.metodo_pago,
            p.fecha_pago
         FROM pagos p
         JOIN rutas r ON r.id = p.ruta_id
         JOIN usuarios u ON u.id = p.cobrador_id
         WHERE p.cobrador_id = $1
           AND p.idempotency_key = $2
           AND u.activo = TRUE
           AND (
                u.rol = 'admin'
                OR (
                    u.rol = 'cobrador'
                    AND r.cobrador_id = u.id
                )
           )`,
        [cobradorId, idempotencyKey]
    );

    return result.rows[0] ?? null;

};



module.exports = {
    obtenerSaldoCuota,
    insertarPago,
    marcarCuotaPagada,
    contarCuotasNoPagadas,
    marcarCreditoPago,
    listarPagos,
    listarPagosPorCredito,
    obtenerContextoCuota,
    obtenerCuotaParaActualizar,
    existeCreditoAccesible,
    listarCuotasPendientes,
    obtenerResumenPagos,
    obtenerPagoPorIdempotencia,
    verificarOperacionPago
};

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
        fechaPago
    }
) => {

    const result = await client.query(
        `INSERT INTO pagos (
            cuota_id,
            ruta_id,
            cobrador_id,
            monto,
            metodo_pago,
            fecha_pago
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
            id,
            cuota_id,
            ruta_id,
            cobrador_id,
            monto,
            metodo_pago,
            fecha_pago`,
        [
            cuotaId,
            rutaId,
            cobradorId,
            monto,
            metodoPago,
            fechaPago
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


const listarPagos = async (cobradorId) => {
    const result = await pool.query(
        `SELECT p.id, p.monto, p.metodo_pago, p.fecha_pago,
                q.id AS cuota_id, q.numero_cuota,
                cr.id AS credito_id, cl.nombre AS cliente
         FROM pagos p
         JOIN cuotas q    ON q.id = p.cuota_id
         JOIN creditos cr ON cr.id = q.credito_id
         JOIN clientes cl ON cl.id = cr.cliente_id
         JOIN rutas r ON r.id = p.ruta_id
         WHERE ($1::int IS NULL OR r.cobrador_id = $1)
         ORDER BY p.fecha_pago DESC`,
        [cobradorId]
    );
    return result.rows;
};

const listarPagosPorCredito = async (creditoId, cobradorId) => {
    const result = await pool.query(
        `SELECT p.id, p.monto, p.metodo_pago, p.fecha_pago,
                q.id AS cuota_id, q.numero_cuota
         FROM pagos p
         JOIN cuotas q    ON q.id = p.cuota_id
         JOIN creditos cr ON cr.id = q.credito_id
         JOIN clientes cl ON cl.id = cr.cliente_id
         JOIN rutas r ON r.id = p.ruta_id
         WHERE cr.id = $1
           AND ($2::int IS NULL OR r.cobrador_id = $2)
         ORDER BY p.fecha_pago`,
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


module.exports = {
    obtenerSaldoCuota,
    insertarPago,
    marcarCuotaPagada,
    contarCuotasNoPagadas,
    marcarCreditoPago,
    listarPagos,
    listarPagosPorCredito,
    obtenerContextoCuota,
    obtenerCuotaParaActualizar
};

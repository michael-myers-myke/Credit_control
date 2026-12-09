const pool = require('../db/pool');


const obtenerCuotaParaPago = async (client, cuotaId, cobradorId) => {
    const result = await client.query(
        `SELECT q.id, q.credito_id, q.valor, q.estado, cr.estado AS estado_credito, cr.ruta_id
        FROM cuotas q
        JOIN creditos cr ON cr.id = q.credito_id
        JOIN clientes cl ON cl.id = cr.cliente_id
        JOIN rutas r ON r.id = cl.ruta_id
        WHERE q.id = $1
            AND ($2::int IS NULL OR r.cobrador_id = $2)
        FOR UPDATE OF q`,
        [cuotaId, cobradorId]
    );
    return result.rows[0];
};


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


const insertarPago = async (client, { cuotaId, rutaId, cobradorId, monto, metodoPago }) => {
    const result = await client.query(
        `INSERT into pagos (cuota_id, ruta_id, cobrador_id, monto, metodo_pago, fecha_pago)
        VALUES ($1, $2, $3, $4, $5,  NOW()) 
        RETURNING id, cuota_id, ruta_id, cobrador_id, monto, metodo_pago, fecha_pago`,
        [cuotaId, rutaId, cobradorId, monto, metodoPago]
    );
    return result.rows[0];
};


const marcarCuotaPagada = async (client, cuotaId) => {
    const result = await client.query(
        `UPDATE cuotas SET estado = 'pagada' WHERE id = $1`,
        [cuotaId]
    );
};


const contarCuotasNoPagadas = async (client, creditoId) => {
    const result = await client.query(
        `SELECT COUNT(*) AS  total FROM cuotas WHERE credito_id = $1 AND estado <> 'pagada'`,
        [creditoId]
    );
    return Number(result.rows[0].total);
};


const marcarCreditoPago = async (client, creditoId) => {
    const result = await client.query(
        `UPDATE creditos SET estado = 'pagado' WHERE id = $1`,
        [creditoId]
    );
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
         JOIN rutas r     ON r.id = cl.ruta_id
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
         JOIN rutas r     ON r.id = cl.ruta_id
         WHERE cr.id = $1
           AND ($2::int IS NULL OR r.cobrador_id = $2)
         ORDER BY p.fecha_pago`,
        [creditoId, cobradorId]
    );
    return result.rows;
};

module.exports = {
    obtenerCuotaParaPago,
    obtenerSaldoCuota,
    insertarPago,
    marcarCuotaPagada,
    contarCuotasNoPagadas,
    marcarCreditoPago,
    listarPagos,
    listarPagosPorCredito,
};

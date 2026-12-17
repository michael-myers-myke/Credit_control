const pool = require('../db/pool');


const obtenerOperacionPago = async (
    usuarioId,
    idempotencyKey,
    client = pool
) => {

    const result = await client.query(
        `SELECT *
         FROM pagos_operaciones
         WHERE usuario_id = $1
           AND idempotency_key = $2`,
        [usuarioId, idempotencyKey]
    );

    return result.rows[0] ?? null;

};


const crearOperacionPago = async (
    client,
    {
        usuarioId,
        idempotencyKey,
        cuotaId,
        monto,
        metodoPago,
        saldoEsperado
    }
) => {

    const result = await client.query(
        `INSERT INTO pagos_operaciones (
            usuario_id,
            idempotency_key,
            cuota_id,
            monto,
            metodo_pago,
            saldo_esperado,
            estado
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'pendiente')
        RETURNING *`,
        [
            usuarioId,
            idempotencyKey,
            cuotaId,
            monto,
            metodoPago,
            saldoEsperado
        ]
    );

    return result.rows[0];

};


const marcarOperacionRegistrada = async (
    client,
    operacionId,
    pagoId
) => {

    const result = await client.query(
        `UPDATE pagos_operaciones
         SET estado = 'registrada',
             pago_id = $2
         WHERE id = $1
           AND estado = 'pendiente'
         RETURNING *`,
        [operacionId, pagoId]
    );

    return result.rows[0] ?? null;

};


const marcarOperacionRechazada = async (
    client,
    operacionId,
    codigoRechazo
) => {

    const result = await client.query(
        `UPDATE pagos_operaciones
         SET estado = CASE
                WHEN $2 = 'SALDO_DESACTUALIZADO'
                    THEN 'desactualizada'
                ELSE 'rechazada'
             END,
             codigo_rechazo = $2
         WHERE id = $1
           AND estado = 'pendiente'
           AND pago_id IS NULL
         RETURNING *`,
        [
            operacionId,
            codigoRechazo
        ]
    );

    return result.rows[0] ?? null;

};


const descartarOperacionPago = async (
    client,
    {
        operacionId,
        administradorId,
        motivo
    }
) => {

    const result = await client.query(
        `UPDATE pagos_operaciones
         SET estado = 'descartada',
             resuelto_por = $2,
             motivo_resolucion = $3,
             resuelto_en = NOW()
         WHERE id = $1
           AND estado IN ('pendiente', 'rechazada')
           AND pago_id IS NULL
         RETURNING *`,
        [
            operacionId,
            administradorId,
            motivo
        ]
    );

    return result.rows[0] ?? null;

};


// Descarte de una operación histórica
// que no llegó a persistirse en el servidor.
const crearOperacionHistoricaDescartada = async (
    client,
    {
        usuarioId,
        idempotencyKey,
        cuotaId,
        monto,
        metodoPago,
        administradorId,
        motivo
    }
) => {

    const result = await client.query(
        `INSERT INTO pagos_operaciones (
            usuario_id,
            idempotency_key,
            cuota_id,
            monto,
            metodo_pago,
            saldo_esperado,
            estado,
            resuelto_por,
            motivo_resolucion,
            resuelto_en
        )
        VALUES (
            $1, $2, $3, $4, $5,
            NULL, 'descartada',
            $6, $7, NOW()
        )
        RETURNING *`,
        [
            usuarioId,
            idempotencyKey,
            cuotaId,
            monto,
            metodoPago,
            administradorId,
            motivo
        ]
    );

    return result.rows[0];

};


const listarOperacionesRevision = async () => {

    const result = await pool.query(
        `SELECT
            o.id,
            o.usuario_id,
            u.nombre AS usuario,
            o.idempotency_key,
            o.cuota_id,
            q.numero_cuota,
            q.credito_id,
            o.monto::text AS monto,
            o.metodo_pago,
            o.saldo_esperado::text AS saldo_esperado,
            o.estado,
            o.codigo_rechazo,
            o.creado_en
         FROM pagos_operaciones o
         JOIN usuarios u
            ON u.id = o.usuario_id
         JOIN cuotas q
            ON q.id = o.cuota_id
         WHERE o.estado IN ('pendiente', 'rechazada')
         ORDER BY o.creado_en ASC, o.id ASC
         LIMIT 100`
    );

    return result.rows;

};


module.exports = {
    obtenerOperacionPago,
    crearOperacionPago,
    marcarOperacionRegistrada,
    marcarOperacionRechazada,
    descartarOperacionPago,
    crearOperacionHistoricaDescartada,
    listarOperacionesRevision
};
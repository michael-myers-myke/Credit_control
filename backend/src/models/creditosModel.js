
const pool = require('../db/pool');



const crearCredito = async (datos, cuotas) => {
    const { clienteId, rutaId, usuarioId, monto, tasaInteres, numCuotas, periodicidad, fechaDesembolso } = datos;


    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const creditoResult = await client.query(
            `INSERT INTO creditos
            (cliente_id, ruta_id, usuario_id, monto, tasa_interes, num_cuotas, periodicidad, fecha_desembolso, estado)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8,  'activo')
            RETURNING id, cliente_id, ruta_id, usuario_id, monto, tasa_interes, num_cuotas,
               periodicidad, TO_CHAR(fecha_desembolso, 'YYYY-MM-DD') AS fecha_desembolso, estado`,
            [clienteId, rutaId, usuarioId, monto, tasaInteres, numCuotas, periodicidad, fechaDesembolso]
        );

        const credito = creditoResult.rows[0];


        const cuotasGuardadas = [];

        for (const cuota of cuotas) {
            const cuotaResult = await client.query(
                `INSERT INTO cuotas
                (credito_id, numero_cuota, fecha_vencimiento, valor, estado)
                VALUES ($1, $2, $3, $4, 'pendiente') RETURNING *`,
                [credito.id, cuota.numero, cuota.fechaVencimiento, cuota.valor]
            );
            cuotasGuardadas.push(cuotaResult.rows[0]);
        }


        await client.query('COMMIT');
        return { ...credito, cuotas: cuotasGuardadas };

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};


const listarCreditos = async () => {
    const result = await pool.query(
        `SELECT cr.id, cr.monto, cr.tasa_interes, cr.num_cuotas, cr.periodicidad,
                cr.fecha_desembolso, cr.estado,
                cl.id AS cliente_id, cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl ON cl.id = cr.cliente_id
         ORDER BY cr.id DESC`
    );
    return result.rows;
};

// COBRADOR: créditos de clientes de SUS rutas
const listarCreditosPorCobrador = async (cobradorId) => {
    const result = await pool.query(
        `SELECT cr.id, cr.monto, cr.tasa_interes, cr.num_cuotas, cr.periodicidad,
                cr.fecha_desembolso, cr.estado,
                cl.id AS cliente_id, cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl ON cl.id = cr.cliente_id
         JOIN rutas r     ON r.id = cl.ruta_id
         WHERE r.cobrador_id = $1
         ORDER BY cr.id DESC`,
        [cobradorId]
    );
    return result.rows;
};

// ADMIN: un crédito
const obtenerCreditoPorId = async (id) => {
    const result = await pool.query(
        `SELECT cr.id, cr.monto, cr.tasa_interes, cr.num_cuotas, cr.periodicidad,
                cr.fecha_desembolso, cr.estado,
                cl.id AS cliente_id, cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl ON cl.id = cr.cliente_id
         WHERE cr.id = $1`,
        [id]
    );
    return result.rows[0];
};

// COBRADOR: un crédito, SOLO si el cliente es de una de sus rutas
const obtenerCreditoPorIdYCobrador = async (id, cobradorId) => {
    const result = await pool.query(
        `SELECT cr.id, cr.monto, cr.tasa_interes, cr.num_cuotas, cr.periodicidad,
                cr.fecha_desembolso, cr.estado,
                cl.id AS cliente_id, cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl ON cl.id = cr.cliente_id
         JOIN rutas r     ON r.id = cl.ruta_id
         WHERE cr.id = $1 AND r.cobrador_id = $2`,
        [id, cobradorId]
    );
    return result.rows[0];
};

const listarCuotasPorCredito = async (creditoId) => {
    const result = await pool.query(
        `SELECT id, numero_cuota, fecha_vencimiento, valor, estado
         FROM cuotas
         WHERE credito_id = $1
         ORDER BY numero_cuota`,
        [creditoId]
    );
    return result.rows;
};

const cambiarEstadoCredito = async (id, estado) => {
    const result = await pool.query(
        `UPDATE creditos SET estado = $1
         WHERE id = $2
         RETURNING id, estado`,
        [estado, id]
    );
    return result.rows[0];
};

module.exports = {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador,
    listarCuotasPorCredito,
    cambiarEstadoCredito,
};

const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');

const {
    obtenerRutaParaActualizar
} = require('./rutasModel');

const {
    obtenerUsuarioParaActualizar
} = require('./userModel');

const {
    existenCierresDesdeFecha
} = require('./cierresModel');

const {
    obtenerSaldoMinimoDesdeFecha
} = require('./cajaModel');

const {
    validarMontoPositivo,
    aCentavos,
    aTexto
} = require('../utils/dinero');

const {
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');


// Validar y bloquear el contexto del crédito
const validarRutaParaCredito = async (
    datos,
    client
) => {

    const {
        rutaId,
        usuarioId,
        clienteId
    } = datos;

    // Bloquear y comprobar el usuario
    const usuario = await obtenerUsuarioParaActualizar(
        usuarioId,
        client
    );

    if (!usuario || !usuario.activo) {
        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );
    }

    if (!['admin', 'cobrador'].includes(usuario.rol)) {
        throw new ErrorNegocio(
            'No tienes permisos para crear créditos',
            403
        );
    }

    // Bloquear la ruta
    const ruta = await obtenerRutaParaActualizar(
        rutaId,
        client
    );

    if (!ruta) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    // Verificar la asignación actual
    if (
        usuario.rol === 'cobrador' &&
        ruta.cobrador_id !== usuario.id
    ) {
        throw new ErrorNegocio(
            'No tienes permisos sobre esta ruta',
            403
        );
    }

    // Verificar el estado actual
    if (!ruta.activa) {
        throw new ErrorNegocio(
            'No puedes registrar créditos en una ruta inactiva',
            409
        );
    }

    // Verificar que el cliente continúa en la ruta
    const result = await client.query(
        `SELECT id, ruta_id
         FROM clientes
         WHERE id = $1
         FOR UPDATE`,
        [clienteId]
    );

    const cliente = result.rows[0];

    if (!cliente) {
        throw new ErrorNegocio(
            'Cliente no encontrado',
            404
        );
    }

    if (cliente.ruta_id !== ruta.id) {
        throw new ErrorNegocio(
            'La ruta del cliente cambió. Intenta nuevamente',
            409
        );
    }

};


// Crear crédito y cuotas
const crearCredito = async (datos, cuotas) => {

    const {
        clienteId,
        rutaId,
        usuarioId,
        monto,
        tasaInteres,
        numCuotas,
        periodicidad,
        fechaDesembolso
    } = datos;

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Validar y bloquear los registros
        await validarRutaParaCredito(datos, client);

        // Obtener fecha actual de Colombia
        const fechaOperacion = hoyColombia();

        // Validar fecha de desembolso
        if (
            typeof fechaDesembolso !== 'string' ||
            !esFechaValida(fechaDesembolso)
        ) {
            throw new ErrorNegocio(
                'La fecha de desembolso no es válida',
                400
            );
        }

        // Impedir desembolsos futuros
        if (fechaDesembolso > fechaOperacion) {
            throw new ErrorNegocio(
                'No puedes registrar desembolsos con fecha futura',
                400
            );
        }

        // Proteger cierres contables vigentes
        if (await existenCierresDesdeFecha(
            rutaId,
            fechaDesembolso,
            client
        )) {
            throw new ErrorNegocio(
                'El desembolso afecta cierres contables vigentes',
                409
            );
        }

        // Validar monto con precisión monetaria
        const montoCentavos = validarMontoPositivo(
            monto
        );

        // RF-05: Obtener el menor saldo diario
        // de todas las fechas afectadas
        const saldoMinimo =
            await obtenerSaldoMinimoDesdeFecha(
                rutaId,
                fechaDesembolso,
                fechaOperacion,
                client
            );

        const saldoMinimoCentavos =
            aCentavos(saldoMinimo);

        // Impedir desembolsos que generen saldo negativo
        if (montoCentavos > saldoMinimoCentavos) {
            throw new ErrorNegocio(
                'Saldo insuficiente para realizar el desembolso en las fechas afectadas',
                409
            );
        }

        // Registrar crédito
        const creditoResult = await client.query(
            `INSERT INTO creditos
            (
                cliente_id,
                ruta_id,
                usuario_id,
                monto,
                tasa_interes,
                num_cuotas,
                periodicidad,
                fecha_desembolso,
                estado
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, 'activo'
            )
            RETURNING
                id,
                cliente_id,
                ruta_id,
                usuario_id,
                monto,
                tasa_interes,
                num_cuotas,
                periodicidad,
                TO_CHAR(
                    fecha_desembolso,
                    'YYYY-MM-DD'
                ) AS fecha_desembolso,
                estado`,
            [
                clienteId,
                rutaId,
                usuarioId,
                aTexto(montoCentavos),
                tasaInteres,
                numCuotas,
                periodicidad,
                fechaDesembolso
            ]
        );

        const credito = creditoResult.rows[0];

        const cuotasGuardadas = [];

        // Registrar cuotas del crédito
        for (const cuota of cuotas) {

            const cuotaResult = await client.query(
                `INSERT INTO cuotas
                (
                    credito_id,
                    numero_cuota,
                    fecha_vencimiento,
                    valor,
                    estado
                )
                VALUES (
                    $1, $2, $3, $4, 'pendiente'
                )
                RETURNING *`,
                [
                    credito.id,
                    cuota.numero,
                    cuota.fechaVencimiento,
                    cuota.valor
                ]
            );

            cuotasGuardadas.push(
                cuotaResult.rows[0]
            );

        }

        // Confirmar transacción
        await client.query('COMMIT');

        return {
            ...credito,
            cuotas: cuotasGuardadas
        };

    } catch (error) {

        await client.query('ROLLBACK');

        throw error;

    } finally {

        client.release();

    }

};


// ADMIN: listar todos los créditos
const listarCreditos = async () => {

    const result = await pool.query(
        `SELECT
            cr.ruta_id,
            cr.cancelado_por,
            cr.cancelado_en,
            cr.motivo_cancelacion,
            cr.tipo_cancelacion,
            cr.id,
            cr.monto,
            cr.tasa_interes,
            cr.num_cuotas,
            cr.periodicidad,
            cr.fecha_desembolso,
            cr.estado,
            cl.id AS cliente_id,
            cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl
            ON cl.id = cr.cliente_id
         ORDER BY cr.id DESC`
    );

    return result.rows;

};


// COBRADOR: créditos de sus rutas
const listarCreditosPorCobrador = async (
    cobradorId
) => {

    const result = await pool.query(
        `SELECT
            cr.ruta_id,
            cr.cancelado_por,
            cr.cancelado_en,
            cr.motivo_cancelacion,
            cr.tipo_cancelacion,
            cr.id,
            cr.monto,
            cr.tasa_interes,
            cr.num_cuotas,
            cr.periodicidad,
            cr.fecha_desembolso,
            cr.estado,
            cl.id AS cliente_id,
            cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl
            ON cl.id = cr.cliente_id
         JOIN rutas r
            ON r.id = cr.ruta_id
         WHERE r.cobrador_id = $1
         ORDER BY cr.id DESC`,
        [cobradorId]
    );

    return result.rows;

};


// ADMIN: obtener un crédito por ID
const obtenerCreditoPorId = async (id) => {

    const result = await pool.query(
        `SELECT
            cr.ruta_id,
            cr.cancelado_por,
            cr.cancelado_en,
            cr.motivo_cancelacion,
            cr.tipo_cancelacion,
            cr.id,
            cr.monto,
            cr.tasa_interes,
            cr.num_cuotas,
            cr.periodicidad,
            cr.fecha_desembolso,
            cr.estado,
            cl.id AS cliente_id,
            cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl
            ON cl.id = cr.cliente_id
         WHERE cr.id = $1`,
        [id]
    );

    return result.rows[0];

};


// COBRADOR: obtener crédito de una de sus rutas
const obtenerCreditoPorIdYCobrador = async (
    id,
    cobradorId
) => {

    const result = await pool.query(
        `SELECT
            cr.ruta_id,
            cr.cancelado_por,
            cr.cancelado_en,
            cr.motivo_cancelacion,
            cr.tipo_cancelacion,
            cr.id,
            cr.monto,
            cr.tasa_interes,
            cr.num_cuotas,
            cr.periodicidad,
            cr.fecha_desembolso,
            cr.estado,
            cl.id AS cliente_id,
            cl.nombre AS cliente
         FROM creditos cr
         JOIN clientes cl
            ON cl.id = cr.cliente_id
         JOIN rutas r
            ON r.id = cr.ruta_id
         WHERE cr.id = $1
           AND r.cobrador_id = $2`,
        [id, cobradorId]
    );

    return result.rows[0];

};


// Listar cuotas de un crédito
const listarCuotasPorCredito = async (
    creditoId
) => {

    const result = await pool.query(
        `SELECT
            id,
            numero_cuota,
            fecha_vencimiento,
            valor,
            estado
         FROM cuotas
         WHERE credito_id = $1
         ORDER BY numero_cuota`,
        [creditoId]
    );

    return result.rows;

};


// Verificar si una ruta tiene créditos pendientes
const tieneCreditosPendientes = async (
    rutaId,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM creditos
            WHERE ruta_id = $1
              AND estado IN ('activo', 'mora')
        ) AS tiene_creditos_pendientes`,
        [rutaId]
    );

    return result.rows[0].tiene_creditos_pendientes;

};


// Obtener la ruta histórica de un crédito
const obtenerRutaDeCredito = async (
    creditoId,
    client = pool
) => {

    const result = await client.query(
        `SELECT id, ruta_id
         FROM creditos
         WHERE id = $1`,
        [creditoId]
    );

    return result.rows[0];

};


// Obtener y bloquear un crédito
const obtenerCreditoParaActualizar = async (
    creditoId,
    client
) => {

    const result = await client.query(
        `SELECT
            id,
            cliente_id,
            ruta_id,
            usuario_id,
            monto,
            estado,
            TO_CHAR(
                fecha_desembolso,
                'YYYY-MM-DD'
            ) AS fecha_desembolso,
            cancelado_por,
            cancelado_en,
            motivo_cancelacion,
            tipo_cancelacion
         FROM creditos
         WHERE id = $1
         FOR UPDATE`,
        [creditoId]
    );

    return result.rows[0];

};


// Verificar si un crédito tiene pagos asociados
const tienePagosAsociados = async (
    creditoId,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM pagos p
            JOIN cuotas c
                ON c.id = p.cuota_id
            WHERE c.credito_id = $1
        ) AS tiene_pagos`,
        [creditoId]
    );

    return result.rows[0].tiene_pagos;

};


// Anular crédito conservando su historial
const anularCredito = async (
    {
        creditoId,
        usuarioId,
        motivo,
        tipoCancelacion
    },
    client
) => {

    const result = await client.query(
        `UPDATE creditos
         SET
            estado = 'cancelado',
            cancelado_por = $2,
            cancelado_en = NOW(),
            motivo_cancelacion = $3,
            tipo_cancelacion = $4,
            actualizado_en = NOW()
         WHERE id = $1
           AND estado IN ('activo', 'mora')
         RETURNING
            id,
            ruta_id,
            monto,
            estado,
            cancelado_por,
            cancelado_en,
            motivo_cancelacion,
            tipo_cancelacion,
            actualizado_en`,
        [
            creditoId,
            usuarioId,
            motivo,
            tipoCancelacion
        ]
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
    tieneCreditosPendientes,
    obtenerRutaDeCredito,
    obtenerCreditoParaActualizar,
    tienePagosAsociados,
    anularCredito
};

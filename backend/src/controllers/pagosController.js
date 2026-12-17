const {
    listarPagos,
    listarPagosPorCredito,
    existeCreditoAccesible,
    listarCuotasPendientes,
    obtenerResumenPagos,
    verificarOperacionPago
} = require('../models/pagosModel');

const {
    registrarPago,
    resolverDescarteOperacion
} = require('../services/pagosService');

const {
    obtenerOperacionPago,
    listarOperacionesRevision
} = require('../models/pagosOperacionesModel');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    validarClaveIdempotencia
} = require('../utils/idempotencia');


const normalizarId = valor => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor))
    ) {
        throw new ErrorNegocio(
            'El ID no es válido',
            400
        );
    }

    const id = Number(valor);

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        throw new ErrorNegocio(
            'El ID no es válido',
            400
        );
    }

    return id;

};


const hoyColombia = () => {

    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const valores = Object.fromEntries(
        partes.map(({ type, value }) => [type, value])
    );

    return `${valores.year}-${valores.month}-${valores.day}`;

};


const obtenerAlcance = usuario => {

    return usuario.rol === 'admin'
        ? null
        : usuario.id;

};


const manejarError = (error, res, contexto) => {

    if (error instanceof ErrorNegocio) {

        return res.status(error.status).json({
            message: error.message,

            ...(error.codigo && {
                codigo: error.codigo
            }),

            ...(error.detalles && {
                detalles: error.detalles
            })
        });

    }

    if (
        ['23514', '23503', '22003'].includes(error.code)
    ) {

        return res.status(400).json({
            message: 'Los datos no cumplen las reglas del pago'
        });

    }

    if (
        error.code === '23505' &&
        error.constraint === 'uq_pagos_cobrador_idempotency'
    ) {

        return res.status(409).json({
            message:
                'Existe una operación con esta clave. Verifica su estado.'
        });

    }

    if (
        ['40P01', '40001'].includes(error.code)
    ) {

        return res.status(409).json({
            message:
                'Existe una operación concurrente. Verifica el estado antes de reintentar.'
        });

    }

    console.error(contexto, error);

    return res.status(500).json({
        message: 'Error interno del servidor'
    });

};


// Registrar pago
const registrarPagoController = async (
    req,
    res
) => {

    try {

        const idempotencyKey =
            validarClaveIdempotencia(
                req.get('Idempotency-Key')
            );

        const {
            cuota_id,
            monto,
            metodo_pago,
            saldo_esperado
        } = req.body ?? {};

        if (
            cuota_id == null ||
            monto == null ||
            metodo_pago == null
        ) {

            throw new ErrorNegocio(
                'Faltan datos obligatorios',
                400
            );

        }

        const resultado = await registrarPago({
            cuotaId: normalizarId(cuota_id),
            monto,
            metodoPago: metodo_pago,
            saldoEsperado: saldo_esperado,
            cobradorId: req.user.id,
            idempotencyKey
        });

        const {
            reutilizado,
            ...respuesta
        } = resultado;

        return res
            .status(reutilizado ? 200 : 201)
            .json(respuesta);

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al registrar pago:'
        );

    }

};


// Historial general
const listarPagosController = async (req, res) => {

    try {

        const pagos = await listarPagos(
            obtenerAlcance(req.user)
        );

        return res.status(200).json(pagos);

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al listar pagos:'
        );

    }

};


// Historial por crédito
const listarPagosPorCreditoController = async (
    req,
    res
) => {

    try {

        const creditoId = normalizarId(
            req.params.creditoId
        );

        const alcance = obtenerAlcance(req.user);

        const existe = await existeCreditoAccesible(
            creditoId,
            alcance
        );

        if (!existe) {

            throw new ErrorNegocio(
                'Crédito no encontrado',
                404
            );

        }

        const pagos = await listarPagosPorCredito(
            creditoId,
            alcance
        );

        return res.status(200).json(pagos);

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al listar pagos del crédito:'
        );

    }

};


// Cuotas pendientes
const listarCuotasPendientesController = async (
    req,
    res
) => {

    try {

        const cuotas = await listarCuotasPendientes(
            obtenerAlcance(req.user),
            hoyColombia()
        );

        return res.status(200).json(cuotas);

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al listar cuotas pendientes:'
        );

    }

};


// Indicadores
const obtenerResumenPagosController = async (
    req,
    res
) => {

    try {

        const resumen = await obtenerResumenPagos(
            obtenerAlcance(req.user),
            hoyColombia()
        );

        return res.status(200).json(resumen);

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al obtener resumen de pagos:'
        );

    }

};


// Verificar operación
const verificarOperacionPagoController = async (
    req,
    res
) => {

    try {

        const idempotencyKey =
            validarClaveIdempotencia(
                req.params.idempotencyKey
            );

        const pago = await verificarOperacionPago({
            cobradorId: req.user.id,
            idempotencyKey
        });

        if (pago) {

            return res.status(200).json({
                estado: 'registrada',
                pago
            });

        }

        const operacion =
            await obtenerOperacionPago(
                req.user.id,
                idempotencyKey
            );

        if (
            operacion &&
            [
                'pendiente',
                'rechazada',
                'descartada',
                'desactualizada'
            ].includes(operacion.estado)
        ) {

            return res.status(200).json({

                estado: operacion.estado,

                operacion: {

                    usuario_id:
                        operacion.usuario_id,

                    idempotency_key:
                        operacion.idempotency_key,

                    cuota_id:
                        operacion.cuota_id,

                    monto:
                        operacion.monto,

                    metodo_pago:
                        operacion.metodo_pago,

                    saldo_esperado:
                        operacion.saldo_esperado,

                    codigo_rechazo:
                        operacion.codigo_rechazo

                }

            });

        }

        return res.status(200).json({
            estado: 'no_verificable'
        });

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al verificar operación de pago:'
        );

    }

};



const listarOperacionesRevisionController = async (
    req,
    res
) => {

    try {

        const operaciones =
            await listarOperacionesRevision();

        return res.status(200).json(
            operaciones
        );

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al listar operaciones:'
        );

    }

};


const descartarOperacionPagoController = async (
    req,
    res
) => {

    try {

        const usuarioId = normalizarId(
            req.params.usuarioId
        );

        const idempotencyKey =
            validarClaveIdempotencia(
                req.params.idempotencyKey
            );

        const {
            cuota_id,
            monto,
            metodo_pago,
            saldo_esperado,
            motivo
        } = req.body ?? {};

        const operacion =
            await resolverDescarteOperacion({
                administradorId: req.user.id,
                usuarioId,
                idempotencyKey,
                cuotaId: normalizarId(cuota_id),
                monto,
                metodoPago: metodo_pago,
                saldoEsperado: saldo_esperado,
                motivo
            });

        return res.status(200).json({
            estado: 'descartada',
            operacion
        });

    } catch (error) {

        return manejarError(
            error,
            res,
            'Error al descartar operación:'
        );

    }

};



module.exports = {
    registrarPagoController,
    listarPagosController,
    listarPagosPorCreditoController,
    listarCuotasPendientesController,
    obtenerResumenPagosController,
    verificarOperacionPagoController,
    listarOperacionesRevisionController,
    descartarOperacionPagoController
};
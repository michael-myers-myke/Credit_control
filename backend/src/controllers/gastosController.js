const {
    listarGastos
} = require('../models/gastosModel');

const {
    listarOperacionesRevision
} = require('../models/gastosOperacionesModel');

const {
    registrarGasto,
    verificarOperacionGasto,
    descartarOperacionGasto,
    anularGastoService
} = require('../services/gastosService');

const {
    normalizarId,
    normalizarCategoria
} = require('../utils/gastoOperacion');

const {
    esFechaValida
} = require('../utils/fechas');

const {
    ErrorNegocio
} = require('../utils/errores');


// ========================================
// MANEJO CENTRALIZADO DE ERRORES
// ========================================

const manejarErrorGasto = (error, res) => {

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
        error.code === '40P01' ||
        error.code === '40001'
    ) {

        return res.status(409).json({
            message: 'Existe una operación concurrente',
            codigo: 'CONFLICTO_CONCURRENTE'
        });

    }


    console.error(
        'Error en módulo de gastos:',
        error
    );

    return res.status(500).json({
        message: 'Error interno del servidor'
    });

};


// ========================================
// REGISTRAR GASTO
// ========================================

const crearGastoController = async (req, res) => {

    try {

        const {
            ruta_id,
            descripcion,
            monto,
            categoria,
            fecha_operacion
        } = req.body ?? {};

        const resultado = await registrarGasto({
            usuarioId: req.user.id,
            rutaId: ruta_id,
            descripcion,
            monto,
            categoria,
            fechaOperacion: fecha_operacion,
            idempotencyKey: req.get(
                'Idempotency-Key'
            )
        });

        return res.status(
            resultado.reutilizado ? 200 : 201
        ).json(resultado);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


// ========================================
// LISTAR GASTOS
// ========================================

const listarGastosController = async (req, res) => {

    try {

        const {
            ruta_id,
            fecha,
            estado,
            categoria
        } = req.query;

        const rutaId = ruta_id === undefined
            ? null
            : normalizarId(ruta_id);


        if (
            fecha !== undefined &&
            (
                typeof fecha !== 'string' ||
                !esFechaValida(fecha)
            )
        ) {

            throw new ErrorNegocio(
                'fecha debe tener formato YYYY-MM-DD',
                400,
                'FECHA_INVALIDA'
            );

        }


        if (
            estado !== undefined &&
            !['vigente', 'anulado'].includes(estado)
        ) {

            throw new ErrorNegocio(
                'Estado de gasto inválido',
                400,
                'ESTADO_INVALIDO'
            );

        }


        const categoriaNormalizada =
            categoria === undefined
                ? null
                : normalizarCategoria(categoria);


        const gastos = await listarGastos({
            cobradorId:
                req.user.rol === 'admin'
                    ? null
                    : req.user.id,

            rutaId,
            fecha: fecha ?? null,
            estado: estado ?? null,
            categoria: categoriaNormalizada
        });

        return res.status(200).json(gastos);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


// ========================================
// VERIFICAR OPERACIÓN PROPIA
// ========================================

const verificarOperacionController = async (
    req,
    res
) => {

    try {

        const resultado =
            await verificarOperacionGasto({
                usuarioId: req.user.id,
                idempotencyKey: req.params.uuid
            });

        return res.status(200).json(resultado);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


// ========================================
// REVISIÓN ADMINISTRATIVA
// ========================================

const listarRevisionController = async (
    req,
    res
) => {

    try {

        const operaciones =
            await listarOperacionesRevision();

        return res.status(200).json(operaciones);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


// ========================================
// DESCARTAR OPERACIÓN
// ========================================

const descartarOperacionController = async (
    req,
    res
) => {

    try {

        const {
            ruta_id,
            descripcion,
            monto,
            categoria,
            fecha_operacion,
            motivo
        } = req.body ?? {};

        const resultado =
            await descartarOperacionGasto({
                administradorId: req.user.id,
                usuarioId: req.params.usuarioId,
                idempotencyKey: req.params.uuid,
                rutaId: ruta_id,
                descripcion,
                monto,
                categoria,
                fechaOperacion: fecha_operacion,
                motivo
            });

        return res.status(200).json(resultado);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


// ========================================
// ANULAR GASTO
// ========================================

const anularGastoController = async (req, res) => {

    try {

        const { motivo } = req.body ?? {};

        const gasto = await anularGastoService({
            administradorId: req.user.id,
            gastoId: req.params.id,
            motivo
        });

        return res.status(200).json(gasto);

    } catch (error) {

        return manejarErrorGasto(error, res);

    }
};


module.exports = {
    crearGastoController,
    listarGastosController,
    verificarOperacionController,
    listarRevisionController,
    descartarOperacionController,
    anularGastoController
};
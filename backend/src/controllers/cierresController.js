const {
    listarCierres
} = require('../models/cierresModel');

const {
    cerrarDiaService,
    reabrirDiaService
} = require('../services/cierresService');

const {
    esFechaValida
} = require('../utils/fechas');

const {
    ErrorNegocio
} = require('../utils/errores');


const manejarErrorCierre = (error, res) => {

    if (error instanceof ErrorNegocio) {
        return res.status(error.status).json({
            message: error.message
        });
    }

    if (
        error.code === '23505' &&
        error.constraint === 'cierres_dia_vigente_unico'
    ) {
        return res.status(409).json({
            message: 'Ese día ya está cerrado para esta ruta'
        });
    }

    if (
        error.code === '40P01' ||
        error.code === '40001'
    ) {
        return res.status(409).json({
            message: 'Conflicto concurrente. Intenta nuevamente'
        });
    }

    if (error.code === '22003') {
        return res.status(409).json({
            message: 'Los totales del cierre exceden el rango monetario permitido'
        });
    }

    console.error('Error en módulo de cierres:', error);

    return res.status(500).json({
        message: 'Error interno del servidor'
    });

};


const cerrarDiaController = async (req, res) => {

    try {

        const { ruta_id, fecha } = req.body ?? {};

        if (
            !['number', 'string'].includes(typeof ruta_id) ||
            !/^\d+$/.test(String(ruta_id))
        ) {
            return res.status(400).json({
                message: 'ruta_id debe ser un número válido'
            });
        }

        const cierre = await cerrarDiaService({
            rutaId: Number(ruta_id),
            usuarioId: req.user.id,
            fecha,
            revision: req.body.revision
        });

        return res.status(201).json(cierre);

    } catch (error) {

        return manejarErrorCierre(error, res);

    }

};

const reabrirDiaController = async (req, res) => {

    try {

        const { ruta_id, fecha } = req.body ?? {};

        if (
            !['number', 'string'].includes(typeof ruta_id) ||
            !/^\d+$/.test(String(ruta_id))
        ) {
            return res.status(400).json({
                message: 'ruta_id debe ser un número válido'
            });
        }

        const reabierto = await reabrirDiaService({
            rutaId: Number(ruta_id),
            usuarioId: req.user.id,
            fecha
        });

        return res.status(200).json(reabierto);

    } catch (error) {

        return manejarErrorCierre(error, res);

    }

};

const listarCierresController = async (req, res) => {
    try {
        const { ruta_id, fecha } = req.query;

        let rutaId = null;
        if (ruta_id !== undefined) {
            rutaId = Number(ruta_id);
            if (!Number.isInteger(rutaId) || rutaId <= 0) {
                return res.status(400).json({ message: 'ruta_id debe ser un número válido' });
            }
        }
        if (fecha !== undefined && !esFechaValida(fecha)) {
            return res.status(400).json({ message: 'fecha debe tener formato YYYY-MM-DD' });
        }

        const cierres = await listarCierres({
            cobradorId: req.user.rol === 'admin' ? null : req.user.id,
            rutaId,
            fecha: fecha || null,
        });

        return res.status(200).json(cierres);
    } catch (error) {
        console.error('Error al listar cierres:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

module.exports = { cerrarDiaController, reabrirDiaController, listarCierresController };
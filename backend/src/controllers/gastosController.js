const {
    listarGastos
} = require('../models/gastosModel');

const {
    registrarGasto
} = require('../services/gastosService');

const {
    esFechaValida
} = require('../utils/fechas');

const {
    ErrorNegocio
} = require('../utils/errores');



const crearGastoController = async (req, res) => {

    try {

        const {
            ruta_id,
            descripcion,
            monto,
            categoria
        } = req.body ?? {};

        if (
            ruta_id == null ||
            descripcion == null ||
            monto == null
        ) {
            return res.status(400).json({
                message: 'Faltan datos obligatorios'
            });
        }

        if (
            !['number', 'string'].includes(typeof ruta_id) ||
            !/^\d+$/.test(String(ruta_id))
        ) {
            return res.status(400).json({
                message: 'ruta_id debe ser un número válido'
            });
        }

        const gasto = await registrarGasto({
            rutaId: Number(ruta_id),
            usuarioId: req.user.id,
            descripcion,
            monto,
            categoria
        });

        return res.status(201).json(gasto);

    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        if (error.code === '22001') {
            return res.status(400).json({
                message: 'Algún campo excede la longitud permitida'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'La ruta o el usuario indicado no existe'
            });
        }

        if (
            error.code === '23514' ||
            error.code === '22003'
        ) {
            return res.status(400).json({
                message: 'Algún valor no cumple las reglas del gasto'
            });
        }

        if (
            error.code === '40P01' ||
            error.code === '40001'
        ) {
            return res.status(409).json({
                message: 'Existe una operación concurrente. Intenta nuevamente'
            });
        }

        console.error('Error al crear gasto:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};



const listarGastosController = async (req, res) => {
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

        const gastos = await listarGastos({
            cobradorId: req.user.rol === 'admin' ? null : req.user.id,
            rutaId,
            fecha: fecha || null,
        });

        return res.status(200).json(gastos);
    } catch (error) {
        console.error('Error al listar gastos:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};




module.exports = {
    crearGastoController,
    listarGastosController
}
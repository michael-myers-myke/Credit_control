
const { listarPagos, listarPagosPorCredito } = require('../models/pagosModel');
const { registrarPago } = require('../services/pagosService');
const { ErrorNegocio } = require('../utils/errores');


const registrarPagoController = async (req, res) => {

    try {

        const {
            cuota_id,
            monto,
            metodo_pago
        } = req.body ?? {};

        // Validar campos obligatorios
        if (
            cuota_id == null ||
            monto == null ||
            metodo_pago == null
        ) {
            return res.status(400).json({
                message: 'Faltan datos obligatorios'
            });
        }

        // Validar formato del identificador
        if (
            !['number', 'string'].includes(typeof cuota_id) ||
            !/^\d+$/.test(String(cuota_id))
        ) {
            return res.status(400).json({
                message: 'cuota_id debe ser un número válido'
            });
        }

        const cuotaId = Number(cuota_id);

        // Ejecutar el servicio
        const resultado = await registrarPago({
            cuotaId,
            monto,
            metodoPago: metodo_pago,
            cobradorId: req.user.id
        });

        return res.status(201).json(resultado);

    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        if (error.code === '23514') {
            return res.status(400).json({
                message: 'Algún valor no cumple las reglas del pago'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'La cuota o el usuario indicado no existe'
            });
        }

        if (error.code === '22003') {
            return res.status(400).json({
                message: 'El valor supera el rango permitido'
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

        console.error(
            'Error al registrar pago:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};



const listarPagosController = async (req, res) => {
    try {
        const cobradorId = req.user.rol === 'admin' ? null : req.user.id;
        const pagos = await listarPagos(cobradorId);
        return res.status(200).json(pagos);
    } catch (error) {
        console.error('Error al listar pagos:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

const listarPagosPorCreditoController = async (req, res) => {
    try {
        const creditoId = Number(req.params.creditoId);
        if (!Number.isInteger(creditoId) || creditoId <= 0) {
            return res.status(400).json({ message: 'El id debe ser un número válido' });
        }

        const cobradorId = req.user.rol === 'admin' ? null : req.user.id;
        const pagos = await listarPagosPorCredito(creditoId, cobradorId);

        return res.status(200).json(pagos);
    } catch (error) {
        console.error('Error al listar pagos del crédito:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

module.exports = {
    registrarPagoController,
    listarPagosController,
    listarPagosPorCreditoController
};


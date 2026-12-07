
const { listarPagos, listarPagosPorCredito } = require('../models/pagosModel');
const { registrarPago } = require('../services/pagosService');
const { ErrorNegocio } = require('../utils/errores');

const METODOS_PAGO = ['efectivo', 'transferencia'];

const registrarPagoController = async (req, res) => {
    try {
        const { cuota_id, monto, metodo_pago } = req.body;

        //Validaciones
        if (!cuota_id || !monto || !metodo_pago) {
            return res.status(400).json({ msg: "Faltan datos obligatorios" });
        }


        //tipos de datos + rangos y validaciones
        const cuotaId = Number(cuota_id);
        const montoNum = Number(monto);

        if (!Number.isInteger(cuotaId) || cuotaId <= 0) {
            return res.status(400).json({ message: 'cuota_id debe ser un número válido' });
        }
        if (!Number.isFinite(montoNum) || montoNum <= 0) {
            return res.status(400).json({ message: 'El monto debe ser mayor que 0' });
        }
        // Máximo 2 decimales: 15000.505 no es un monto válido
        if (Math.abs(montoNum * 100 - Math.round(montoNum * 100)) > 1e-6) {
            return res.status(400).json({ message: 'El monto admite máximo 2 decimales' });
        }
        if (!METODOS_PAGO.includes(metodo_pago)) {
            return res.status(400).json({ message: `metodo_pago debe ser: ${METODOS_PAGO.join(', ')}` });
        }

        //Enviar Resultado (La logica de pago ya esta en el service)
        const resultado = await registrarPago({
            cuotaId,
            monto: montoNum,
            metodoPago: metodo_pago,
            cobradorId: req.user.id,
            esAdmin: req.user.rol === 'admin',
        });

        return res.status(201).json(resultado);
    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.code === '23514') {
            return res.status(400).json({ message: 'Algún valor no cumple las reglas del pago' });
        }
        if (error.code === '23503') {
            return res.status(400).json({ message: 'La cuota o el usuario indicado no existe' });
        }
        console.error('Error al registrar pago:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
}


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
    listarPagosPorCreditoController,
};


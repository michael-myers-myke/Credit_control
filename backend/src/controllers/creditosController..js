const {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador,
    listarCuotasPorCredito,
    cambiarEstadoCredito
} = require('../models/creditosModel');

const { calcularCuotas, PERIODICIDADES_VALIDAS } = require('../utils/calcularCuotas');
const { obtenerClientePorId, obtenerClientePorIdYCobrador } = require('../models/clientesModel');


const esFechaValida = (texto) => {
    if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCFullYear() === anio &&
        fecha.getUTCMonth() === mes - 1 &&
        fecha.getUTCDate() === dia;
};


const crearCreditoController = async (req, res) => {
    try {
        const { cliente_id, monto, tasa_interes, num_cuotas, periodicidad, fecha_desembolso } = req.body;

        if (!cliente_id || !monto || tasa_interes === undefined || !num_cuotas ||
            !periodicidad || !fecha_desembolso) {
            return res.status(400).json({ message: 'Datos incompletos para crear el crédito' });
        }

        const clienteId = Number(cliente_id);
        const montoNum = Number(monto);
        const tasa = Number(tasa_interes);
        const numCuotas = Number(num_cuotas);

        //Validaciones

        if (!Number.isInteger(clienteId) || clienteId <= 0) {
            return res.status(400).json({ message: 'cliente_id debe ser un número válido' });
        }
        if (!Number.isFinite(montoNum) || montoNum <= 0) {
            return res.status(400).json({ message: 'El monto debe ser mayor que 0' });
        }
        if (!Number.isFinite(tasa) || tasa < 0 || tasa > 100) {
            return res.status(400).json({ message: 'La tasa debe estar entre 0 y 100' });
        }
        if (!Number.isInteger(numCuotas) || numCuotas < 1 || numCuotas > 365) {
            return res.status(400).json({ message: 'num_cuotas debe ser un entero entre 1 y 365' });
        }
        if (!PERIODICIDADES_VALIDAS.includes(periodicidad)) {
            return res.status(400).json({ message: `periodicidad debe ser: ${PERIODICIDADES_VALIDAS.join(', ')}` });
        }
        if (!esFechaValida(fecha_desembolso)) {
            return res.status(400).json({ message: 'fecha_desembolso debe tener formato YYYY-MM-DD' });
        }


        const cliente = req.user.rol === 'admin'
            ? await obtenerClientePorId(clienteId) : await obtenerClientePorIdYCobrador(clienteId, req.user.id);

        if (!cliente) {
            return res.status(400).json({ msg: "El cliente no existe o no ha sido encontrado" });
        }

        const cuotas = calcularCuotas({
            monto: montoNum,
            tasaInteres: tasa,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso
        });

        const credito = await crearCredito(
            {
                clienteId,
                usuarioId: req.user.id,
                monto: montoNum,
                tasaInteres: tasa,
                numCuotas,
                periodicidad,
                fechaDesembolso: fecha_desembolso,
            },
            cuotas
        );

        return res.status(201).json(credito);

    } catch (error) {

        if (error.code === '23503') {
            return res.status(400).json({ message: 'El cliente indicado no existe' });
        }
        if (error.code === '23514') {
            return res.status(400).json({ message: 'Algún valor no cumple las reglas del crédito' });
        }
        if (error.code === '22003') {
            return res.status(400).json({ message: 'Algún número está fuera de rango' });
        }
        console.error('Error al crear crédito:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



const listarCreditosController = async (req, res) => {
    try {
        const creditos = req.user.rol === 'admin'
            ? await listarCreditos()
            : await listarCreditosPorCobrador(req.user.id);

        return res.status(200).json(creditos);
    } catch (error) {
        console.error('Error al listar créditos:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

const obtenerCreditoController = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'El id debe ser un número válido' });
        }

        const credito = req.user.rol === 'admin'
            ? await obtenerCreditoPorId(id)
            : await obtenerCreditoPorIdYCobrador(id, req.user.id);

        // Para el cobrador, "no existe" y "es de otro" se ven igual: 404
        if (!credito) {
            return res.status(404).json({ message: 'Crédito no encontrado' });
        }

        const cuotas = await listarCuotasPorCredito(id);

        return res.status(200).json({ ...credito, cuotas });
    } catch (error) {
        console.error('Error al obtener crédito:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

const anularCreditoController = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: 'El id debe ser un número válido' });
        }

        const credito = await obtenerCreditoPorId(id);
        if (!credito) {
            return res.status(404).json({ message: 'Crédito no encontrado' });
        }
        if (credito.estado !== 'activo') {
            return res.status(409).json({ message: `El crédito ya está ${credito.estado}` });
        }

        const actualizado = await cambiarEstadoCredito(id, 'cancelado');

        return res.status(200).json(actualizado);
    } catch (error) {
        if (error.code === '23514') {
            console.error('CHECK violado:', error.constraint, error.detail);
            return res.status(400).json({ message: 'Estado no permitido' });
        }
        console.error('Error al anular crédito:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

module.exports = {
    crearCreditoController,
    listarCreditosController,
    obtenerCreditoController,
    anularCreditoController,
};
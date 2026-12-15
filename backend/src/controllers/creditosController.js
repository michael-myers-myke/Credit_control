
const {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador,
    listarCuotasPorCredito
} = require('../models/creditosModel');

const {
    anularCreditoService
} = require('../services/creditosService');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    calcularCuotas,
    PERIODICIDADES_VALIDAS
} = require('../utils/calcularCuotas');

const {
    obtenerClientePorId,
    obtenerClientePorIdYCobrador
} = require('../models/clientesModel');

const {
    esFechaValida
} = require('../utils/fechas');

const {
    validarMontoPositivo,
    aTexto
} = require('../utils/dinero');


// Crear crédito
const crearCreditoController = async (req, res) => {

    try {

        const {
            cliente_id,
            monto,
            tasa_interes,
            num_cuotas,
            periodicidad,
            fecha_desembolso
        } = req.body ?? {};

        // Validar campos obligatorios
        if (
            !cliente_id ||
            monto == null ||
            tasa_interes === undefined ||
            !num_cuotas ||
            !periodicidad ||
            !fecha_desembolso
        ) {
            return res.status(400).json({
                message: 'Datos incompletos para crear el crédito'
            });
        }

        // Normalizar datos
        const clienteId = Number(cliente_id);

        // Validar monto mediante BigInt
        const montoCentavos = validarMontoPositivo(
            monto
        );

        // Number únicamente para calcular las cuotas
        const montoNum = Number(
            aTexto(montoCentavos)
        );

        const tasa = Number(tasa_interes);

        const numCuotas = Number(num_cuotas);

        // Validar ID del cliente
        if (
            !Number.isInteger(clienteId) ||
            clienteId <= 0 ||
            clienteId > 2147483647
        ) {
            return res.status(400).json({
                message: 'cliente_id debe ser un número válido'
            });
        }

        // Validar tasa de interés
        if (
            !Number.isFinite(tasa) ||
            tasa < 0 ||
            tasa > 100
        ) {
            return res.status(400).json({
                message: 'La tasa debe estar entre 0 y 100'
            });
        }

        // Validar número de cuotas
        if (
            !Number.isInteger(numCuotas) ||
            numCuotas < 1 ||
            numCuotas > 365
        ) {
            return res.status(400).json({
                message: 'num_cuotas debe ser un entero entre 1 y 365'
            });
        }

        // Validar periodicidad
        if (
            !PERIODICIDADES_VALIDAS.includes(
                periodicidad
            )
        ) {
            return res.status(400).json({
                message: `periodicidad debe ser: ${PERIODICIDADES_VALIDAS.join(', ')}`
            });
        }

        // Validar fecha de desembolso
        if (
            typeof fecha_desembolso !== 'string' ||
            !esFechaValida(fecha_desembolso)
        ) {
            return res.status(400).json({
                message: 'fecha_desembolso debe tener formato YYYY-MM-DD'
            });
        }

        // Obtener cliente según el rol
        const cliente = req.user.rol === 'admin'
            ? await obtenerClientePorId(clienteId)
            : await obtenerClientePorIdYCobrador(
                clienteId,
                req.user.id
            );

        if (!cliente) {
            return res.status(400).json({
                msg: 'El cliente no existe o no ha sido encontrado'
            });
        }

        const rutaId = cliente.ruta_id;

        // La validación de cierres y saldo disponible
        // se realiza dentro de la transacción del modelo.

        // Calcular cuotas
        const cuotas = calcularCuotas({
            monto: montoNum,
            tasaInteres: tasa,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso
        });

        // Crear crédito y cuotas
        const credito = await crearCredito(
            {
                clienteId,
                rutaId,
                usuarioId: req.user.id,
                monto,
                tasaInteres: tasa,
                numCuotas,
                periodicidad,
                fechaDesembolso: fecha_desembolso
            },
            cuotas
        );

        return res.status(201).json(credito);

    } catch (error) {

        // Errores de negocio
        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        // Violación de llave foránea
        if (error.code === '23503') {
            return res.status(400).json({
                message: 'Alguna referencia indicada no existe'
            });
        }

        // Violación de restricciones CHECK
        if (error.code === '23514') {
            return res.status(400).json({
                message: 'Algún valor no cumple las reglas del crédito'
            });
        }

        // Número fuera del rango permitido
        if (error.code === '22003') {
            return res.status(400).json({
                message: 'Algún número está fuera de rango'
            });
        }

        // Conflictos concurrentes
        if (
            error.code === '40P01' ||
            error.code === '40001'
        ) {
            return res.status(409).json({
                message: 'Conflicto concurrente. Intenta nuevamente'
            });
        }

        console.error(
            'Error al crear crédito:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


// Listar créditos según el rol
const listarCreditosController = async (req, res) => {

    try {

        const creditos = req.user.rol === 'admin'
            ? await listarCreditos()
            : await listarCreditosPorCobrador(
                req.user.id
            );

        return res.status(200).json(creditos);

    } catch (error) {

        console.error(
            'Error al listar créditos:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


// Obtener un crédito y sus cuotas
const obtenerCreditoController = async (req, res) => {

    try {

        const id = Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {
            return res.status(400).json({
                message: 'El id debe ser un número válido'
            });
        }

        const credito = req.user.rol === 'admin'
            ? await obtenerCreditoPorId(id)
            : await obtenerCreditoPorIdYCobrador(
                id,
                req.user.id
            );

        // No revelar créditos de otras rutas
        if (!credito) {
            return res.status(404).json({
                message: 'Crédito no encontrado'
            });
        }

        const cuotas = await listarCuotasPorCredito(
            id
        );

        return res.status(200).json({
            ...credito,
            cuotas
        });

    } catch (error) {

        console.error(
            'Error al obtener crédito:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


// Anular crédito
const anularCreditoController = async (req, res) => {

    try {

        const creditoId = Number(req.params.id);

        const {
            motivo,
            tipo_cancelacion
        } = req.body ?? {};

        const resultado = await anularCreditoService({
            creditoId,
            usuarioId: req.user.id,
            motivo,
            tipoCancelacion: tipo_cancelacion
        });

        return res.status(200).json(resultado);

    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'La operación genera un registro duplicado'
            });
        }

        if (error.code === '23514') {
            return res.status(400).json({
                message: 'La operación no cumple las restricciones financieras'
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

        console.error(
            'Error al anular crédito:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


module.exports = {
    crearCreditoController,
    listarCreditosController,
    obtenerCreditoController,
    anularCreditoController
};

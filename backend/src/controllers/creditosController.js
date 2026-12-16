
const {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador
} = require('../models/creditosModel');

const {
    anularCreditoService
} = require('../services/creditosService');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    calcularCuotas,
    validarTasaInteres,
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



// Validar identificadores INTEGER de PostgreSQL
const normalizarId = valor => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor))
    ) {
        return null;
    }

    const id = Number(valor);

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        return null;
    }

    return id;

};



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
            cliente_id == null ||
            monto == null ||
            tasa_interes == null ||
            num_cuotas == null ||
            !periodicidad ||
            !fecha_desembolso
        ) {
            return res.status(400).json({
                message: 'Datos incompletos para crear el crédito'
            });
        }

        // Validar formato del ID del cliente
        if (
            !['number', 'string'].includes(
                typeof cliente_id
            ) ||
            !/^\d+$/.test(String(cliente_id))
        ) {
            return res.status(400).json({
                message: 'cliente_id debe ser un número válido'
            });
        }

        const clienteId = Number(cliente_id);

        if (
            !Number.isInteger(clienteId) ||
            clienteId <= 0 ||
            clienteId > 2147483647
        ) {
            return res.status(400).json({
                message: 'cliente_id debe ser un número válido'
            });
        }

        // Validar capital con BigInt
        const montoCentavos =
            validarMontoPositivo(monto);

        // Normalizar capital como texto decimal
        const montoNormalizado =
            aTexto(montoCentavos);

        // Validar tasa de interés
        const tasaCentavos =
            validarTasaInteres(tasa_interes);

        // Normalizar tasa como texto decimal
        const tasaNormalizada =
            aTexto(tasaCentavos);

        // Validar formato de cantidad de cuotas
        if (
            !['number', 'string'].includes(
                typeof num_cuotas
            ) ||
            !/^\d+$/.test(String(num_cuotas))
        ) {
            return res.status(400).json({
                message: 'num_cuotas debe ser un entero entre 1 y 365'
            });
        }

        const numCuotas = Number(num_cuotas);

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
                message: 'El cliente no existe o no ha sido encontrado'
            });
        }

        const rutaId = cliente.ruta_id;

        // Calcular cuotas con precisión monetaria
        const cuotas = calcularCuotas({
            monto: montoNormalizado,
            tasaInteres: tasaNormalizada,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso
        });

        // Crear crédito y cuotas
        // Las protecciones financieras se mantienen
        // dentro de la transacción del modelo
        const credito = await crearCredito(
            {
                clienteId,
                rutaId,
                usuarioId: req.user.id,
                monto: montoNormalizado,
                tasaInteres: tasaNormalizada,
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
// Obtener un crédito y sus cuotas
const obtenerCreditoController = async (req, res) => {

    try {

        const id = normalizarId(req.params.id);

        if (id === null) {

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

        return res.status(200).json(credito);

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

        const creditoId = normalizarId(req.params.id);

        if (creditoId === null) {

            return res.status(400).json({
                message: 'El id debe ser un número válido'
            });

        }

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

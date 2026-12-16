
const {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador,
    verificarOperacionCredito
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
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');

const {
    validarMontoPositivo,
    aTexto
} = require('../utils/dinero');


const {
    formatearVistaPreviaCredito
} = require('../utils/formatearVistaPreviaCredito');

const {
    validarClaveIdempotencia
} = require('../utils/idempotencia');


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




// Vista previa del crédito en entorno de pruebas
const vistaPreviaCreditoController = async (req, res) => {

    try {

        // Restringir esta etapa al entorno de desarrollo
        if (process.env.NODE_ENV !== 'development') {
            return res.status(403).json({
                message: 'Vista previa QA no disponible'
            });
        }

        const {
            cliente_id,
            monto,
            tasa_interes,
            num_cuotas,
            periodicidad,
            fecha_desembolso
        } = req.body ?? {};


        // 1. Validar campos obligatorios
        if (
            cliente_id == null ||
            monto == null ||
            tasa_interes == null ||
            num_cuotas == null ||
            !periodicidad ||
            !fecha_desembolso
        ) {
            return res.status(400).json({
                message: 'Datos incompletos para la vista previa'
            });
        }


        // 2. Validar identificador
        const clienteId = normalizarId(cliente_id);

        if (clienteId === null) {
            return res.status(400).json({
                message: 'cliente_id debe ser un número válido'
            });
        }


        // 3. Validar formatos existentes
        const montoNormalizado = aTexto(
            validarMontoPositivo(monto)
        );

        const tasaNormalizada = aTexto(
            validarTasaInteres(tasa_interes)
        );


        // 4. Validar cantidad de cuotas
        const numCuotas = normalizarId(num_cuotas);

        if (numCuotas === null || numCuotas > 365) {
            return res.status(400).json({
                message: 'num_cuotas debe ser un entero entre 1 y 365'
            });
        }


        // 5. Validar periodicidad
        if (!PERIODICIDADES_VALIDAS.includes(periodicidad)) {
            return res.status(400).json({
                message: 'La periodicidad no es válida'
            });
        }


        // 6. Validar fecha
        if (!esFechaValida(fecha_desembolso)) {
            return res.status(400).json({
                message: 'La fecha de desembolso no es válida'
            });
        }

        if (fecha_desembolso > hoyColombia()) {
            return res.status(400).json({
                message: 'La fecha no puede ser futura'
            });
        }


        // 7. Consultar cliente según el rol
        const cliente = req.user.rol === 'admin'

            ? await obtenerClientePorId(clienteId)

            : await obtenerClientePorIdYCobrador(
                clienteId,
                req.user.id
            );


        if (!cliente) {
            return res.status(404).json({
                message: 'Cliente no encontrado'
            });
        }


        // 8. Validar estado de la ruta
        if (cliente.ruta_activa !== true) {
            return res.status(409).json({
                message: 'La ruta del cliente no está activa'
            });
        }


        // 9. Calcular la vista previa
        const cuotas = calcularCuotas({
            monto: montoNormalizado,
            tasaInteres: tasaNormalizada,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso
        });

        // 10. Adaptar la respuesta al contrato del frontend
        const vistaPrevia = formatearVistaPreviaCredito({
            clienteId,
            monto: montoNormalizado,
            tasaInteres: tasaNormalizada,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso,
            cuotas
        });

        // 11. Responder sin registrar información
        return res.status(200).json(vistaPrevia);

    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        console.error(
            'Error en vista previa del crédito:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};




// Crear crédito

// Crear crédito con idempotencia
const crearCreditoController = async (req, res) => {

    try {

        // 1. Validar clave de idempotencia
        const idempotencyKey = validarClaveIdempotencia(
            req.get('Idempotency-Key')
        );

        // 2. Obtener datos de la solicitud
        const {
            cliente_id,
            monto,
            tasa_interes,
            num_cuotas,
            periodicidad,
            fecha_desembolso
        } = req.body ?? {};

        // 3. Validar campos obligatorios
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

        // 4. Validar identificador del cliente
        const clienteId = normalizarId(cliente_id);

        if (clienteId === null) {
            return res.status(400).json({
                message: 'cliente_id debe ser un número válido'
            });
        }

        // 5. Validar y normalizar capital
        const montoNormalizado = aTexto(
            validarMontoPositivo(monto)
        );

        // 6. Validar y normalizar tasa de interés
        const tasaNormalizada = aTexto(
            validarTasaInteres(tasa_interes)
        );

        // 7. Validar número de cuotas
        const numCuotas = normalizarId(num_cuotas);

        if (
            numCuotas === null ||
            numCuotas > 365
        ) {
            return res.status(400).json({
                message: 'num_cuotas debe ser un entero entre 1 y 365'
            });
        }

        // 8. Validar periodicidad
        if (!PERIODICIDADES_VALIDAS.includes(periodicidad)) {
            return res.status(400).json({
                message: `periodicidad debe ser: ${PERIODICIDADES_VALIDAS.join(', ')}`
            });
        }

        // 9. Validar fecha de desembolso
        if (
            typeof fecha_desembolso !== 'string' ||
            !esFechaValida(fecha_desembolso)
        ) {
            return res.status(400).json({
                message: 'fecha_desembolso debe tener formato YYYY-MM-DD'
            });
        }

        // 10. Ejecutar operación transaccional
        const resultado = await crearCredito({
            clienteId,
            usuarioId: req.user.id,
            monto: montoNormalizado,
            tasaInteres: tasaNormalizada,
            numCuotas,
            periodicidad,
            fechaDesembolso: fecha_desembolso,
            idempotencyKey
        });

        // 11. Diferenciar creación y recuperación
        return res
            .status(resultado.reutilizado ? 200 : 201)
            .json(resultado.credito);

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

        // Violación de unicidad
        if (error.code === '23505') {

            if (
                error.constraint ===
                'uq_creditos_usuario_idempotency'
            ) {
                return res.status(409).json({
                    message: 'Conflicto de idempotencia. Reintenta utilizando la misma clave'
                });
            }

            return res.status(409).json({
                message: 'La operación genera un registro duplicado'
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
                message: 'Conflicto concurrente. Intenta nuevamente utilizando la misma clave'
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



// Verificar una operación de crédito pendiente en QA
const verificarOperacionCreditoController = async (
    req,
    res
) => {

    // Evitar respuestas almacenadas en caché
    res.set('Cache-Control', 'no-store');

    try {

        // Restringir al entorno de desarrollo
        if (process.env.NODE_ENV !== 'development') {

            return res.status(403).json({

                message:
                    'Verificación de operaciones QA no disponible'

            });

        }


        // Validar UUID recibido como parámetro
        const idempotencyKey =
            validarClaveIdempotencia(

                req.params.idempotencyKey

            );


        // Consultar utilizando el usuario autenticado
        const credito =
            await verificarOperacionCredito({

                usuarioId: req.user.id,

                idempotencyKey

            });


        // No revelar operaciones fuera del alcance
        if (!credito) {

            return res.status(200).json({

                estado: 'no_verificable'

            });

        }


        // Confirmar existencia del registro
        return res.status(200).json({

            estado: 'registrada',

            credito

        });


    } catch (error) {

        if (error instanceof ErrorNegocio) {

            return res.status(error.status).json({

                message: error.message

            });

        }


        console.error(

            'Error al verificar operación de crédito:',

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
    anularCreditoController,
    vistaPreviaCreditoController,
    verificarOperacionCreditoController
};

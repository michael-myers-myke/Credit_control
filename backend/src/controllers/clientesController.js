
const {
    listarClientes,
    listarClientesPorCobrador,
    obtenerClientePorId,
    obtenerClientePorIdYCobrador
} = require('../models/clientesModel');

const {
    crearClienteService
} = require('../services/clientesService');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    validarId
} = require('../utils/contextoFinanciero');


// Crear cliente
const crearClienteController = async (req, res) => {

    try {

        const cliente = await crearClienteService({
            datos: req.body ?? {},
            usuarioId: req.user.id
        });

        return res.status(201).json(cliente);

    } catch (error) {

        // Errores de negocio
        if (error instanceof ErrorNegocio) {

            return res.status(error.status).json({
                message: error.message
            });

        }

        // Registro duplicado
        if (error.code === '23505') {

            return res.status(409).json({
                message: 'Ya existe un cliente con ese documento o un registro relacionado duplicado'
            });

        }

        // Violación de llave foránea
        if (error.code === '23503') {

            return res.status(400).json({
                message: 'La ruta o la ciudad indicada no existe'
            });

        }

        // Longitud de texto excedida
        if (error.code === '22001') {

            return res.status(400).json({
                message: 'Algún campo excede la longitud permitida'
            });

        }

        // Número fuera de rango
        if (error.code === '22003') {

            return res.status(400).json({
                message: 'Algún número está fuera de rango'
            });

        }

        // Restricciones de datos
        if (
            error.code === '23514' ||
            error.code === '23502' ||
            error.code === '22P02'
        ) {

            return res.status(400).json({
                message: 'Algún dato no cumple las restricciones del cliente'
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
            'Error al crear cliente:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


// Listar clientes según el rol
const listarClientesController = async (req, res) => {

    try {

        const clientes = req.user.rol === 'admin'
            ? await listarClientes()
            : await listarClientesPorCobrador(
                req.user.id
            );

        return res.status(200).json(clientes);

    } catch (error) {

        console.error(
            'Error al listar clientes:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


// Obtener cliente por ID
const obtenerClienteController = async (req, res) => {

    try {

        const idTexto = req.params.id;

        const id = Number(idTexto);

        if (
            !/^\d+$/.test(idTexto) ||
            !validarId(id)
        ) {

            return res.status(400).json({
                message: 'El ID del cliente no es válido'
            });

        }

        const cliente = req.user.rol === 'admin'
            ? await obtenerClientePorId(id)
            : await obtenerClientePorIdYCobrador(
                id,
                req.user.id
            );

        // No revelar clientes de otras rutas
        if (!cliente) {

            return res.status(404).json({
                message: 'Cliente no encontrado'
            });

        }

        return res.status(200).json(cliente);

    } catch (error) {

        console.error(
            'Error al obtener cliente:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


module.exports = {
    crearClienteController,
    listarClientesController,
    obtenerClienteController
};

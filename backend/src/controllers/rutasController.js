
const {
    crearRutaService,
    listarRutasService,
    listarRutaPorIdService,
    actualizarRutaService,
    cambiarEstadoRutaService
} = require('../services/rutasService');

const { ErrorNegocio } = require('../utils/errores');


// Manejo de errores
const manejarError = (error, res) => {

    if (error instanceof ErrorNegocio) {

        return res.status(error.status).json({
            message: error.message
        });

    }

    console.error('Error en módulo de rutas:', error);

    return res.status(500).json({
        message: 'Error interno del servidor'
    });

};


// Crear ruta
const crearRutaController = async (req, res) => {

    try {

        const ruta = await crearRutaService(
            req.body ?? {}
        );

        return res.status(201).json(ruta);

    } catch (error) {

        return manejarError(error, res);

    }

};


// Listar rutas
const listarRutasController = async (req, res) => {

    try {

        const rutas = await listarRutasService(
            req.user
        );

        return res.status(200).json(rutas);

    } catch (error) {

        return manejarError(error, res);

    }

};


// Consultar ruta por ID
const listarRutasPorIdController = async (req, res) => {

    try {

        const ruta = await listarRutaPorIdService(
            req.params.id,
            req.user
        );

        return res.status(200).json(ruta);

    } catch (error) {

        return manejarError(error, res);

    }

};


// Actualizar ruta
const actualizarRutaController = async (req, res) => {

    try {

        const ruta = await actualizarRutaService(
            req.params.id,
            req.body ?? {}
        );

        return res.status(200).json(ruta);

    } catch (error) {

        return manejarError(error, res);

    }

};


// Cambiar estado
const cambiarEstadoRutaController = async (req, res) => {

    try {

        const ruta = await cambiarEstadoRutaService(
            req.params.id,
            req.body?.activa,
            req.user.id
        );

        return res.status(200).json(ruta);

    } catch (error) {

        return manejarError(error, res);

    }

};


module.exports = {
    crearRutaController,
    listarRutasController,
    listarRutasPorIdController,
    actualizarRutaController,
    cambiarEstadoRutaController
};

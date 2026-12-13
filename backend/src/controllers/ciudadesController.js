const {
    crearCiudad,
    listarCiudades,
    actualizarCiudad,
    listarCiudadesPorId
} = require('../models/ciudadesModel');



const validarDatosCiudad = (nombre, pais) => {

    if (
        typeof nombre !== 'string' ||
        nombre.trim().length < 2
    ) {
        return 'El nombre de la ciudad debe tener al menos 2 caracteres';
    }

    if (nombre.trim().length > 100) {
        return 'El nombre de la ciudad no puede superar los 100 caracteres';
    }

    if (
        typeof pais !== 'string' ||
        pais.trim().length < 2
    ) {
        return 'El nombre del país debe tener al menos 2 caracteres';
    }

    if (pais.trim().length > 100) {
        return 'El nombre del país no puede superar los 100 caracteres';
    }

    return null;

};


//Funcion controlador para crear ciudad

const crearCiudadController = async (req, res) => {

    try {

        const { nombre, pais } = req.body ?? {};

        const errorValidacion = validarDatosCiudad(
            nombre,
            pais
        );

        if (errorValidacion) {

            return res.status(400).json({
                message: errorValidacion
            });

        }

        const ciudad = await crearCiudad(
            nombre.trim(),
            pais.trim()
        );

        return res.status(201).json(ciudad);

    } catch (error) {

        console.error(
            'Error al crear ciudad:',
            error.message
        );

        if (error.code === '23505') {

            return res.status(409).json({
                message: 'Ya existe una ciudad con esos datos'
            });

        }

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};




//Funcion controlador para Listar y ver las ciudades

const listarCiudadesController = async (req, res) => {

    try {

        const ciudades = await listarCiudades();

        return res.status(200).json(ciudades);

    } catch (error) {

        console.error(
            'Error al listar ciudades:',
            error.message
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};



//Funcion controlador para Listar Ciudad por id

const listarCiudadPorIdController = async (req, res) => {

    try {

        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {

            return res.status(400).json({
                message: 'ID de ciudad inválido'
            });

        }

        const ciudad = await listarCiudadesPorId(id);

        if (!ciudad) {

            return res.status(404).json({
                message: 'Ciudad no encontrada'
            });

        }

        return res.status(200).json(ciudad);

    } catch (error) {

        console.error(
            'Error al consultar ciudad:',
            error.message
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};




const actualizarCiudadController = async (req, res) => {

    try {

        const id = Number(req.params.id);

        const { nombre, pais } = req.body ?? {};

        if (!Number.isSafeInteger(id) || id <= 0) {

            return res.status(400).json({
                message: 'ID de ciudad inválido'
            });

        }

        const errorValidacion = validarDatosCiudad(
            nombre,
            pais
        );

        if (errorValidacion) {

            return res.status(400).json({
                message: errorValidacion
            });

        }

        const ciudad = await actualizarCiudad(
            id,
            nombre.trim(),
            pais.trim()
        );

        if (!ciudad) {

            return res.status(404).json({
                message: 'Ciudad no encontrada'
            });

        }

        return res.status(200).json(ciudad);

    } catch (error) {

        console.error(
            'Error al actualizar ciudad:',
            error.message
        );

        if (error.code === '23505') {

            return res.status(409).json({
                message: 'Ya existe una ciudad con esos datos'
            });

        }

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};




module.exports = {
    crearCiudadController,
    listarCiudadesController,
    listarCiudadPorIdController,
    actualizarCiudadController
}



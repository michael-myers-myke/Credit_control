const {
    crearCiudad,
    listarCiudades,
    actualizarCiudad,
    listarCiudadesPorId
} = require('../models/ciudadesModel');



//Funcion controlador para crear ciudad
const crearCiudadController = async (req, res) => {
    try {
        const { nombre, pais } = req.body;

        if (!nombre || !pais) {
            return res.status(400).json({ msg: "Datos incompletos" });
        }

        const ciudad = await crearCiudad(nombre, pais);

        return res.status(201).json(ciudad);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno con el servidor" });
    }
}



//Funcion controlador para Listar y ver las ciudades
const listarCiudadesController = async (req, res) => {
    try {
        const ciudades = await listarCiudades();
        return res.status(200).json(ciudades);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno del servidor" });
    }
}


//Funcion controlador para Listar Ciudad por id
const listarCiudadPorIdController = async (req, res) => {
    try {
        const id = req.params.id
        const ciudad = await listarCiudadesPorId(id);

        if (!ciudad) {
            return res.status(400).json({ msg: "ciudad no encontrada" });
        }
        return res.status(200).json(ciudad);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno con el servidor" });
    }
}


const actualizarCiudadController = async (req, res) => {
    try {
        const id = req.params.id;
        const { nombre, pais } = req.body;

        if (!nombre || !pais) {
            return res.status(404).json({ msg: "Datos incompletos" });
        }

        const ciudad = await actualizarCiudad(id, nombre, pais);

        return res.status(200).json(ciudad);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno con el servidor" });
    }
}



module.exports = {
    crearCiudadController,
    listarCiudadesController,
    listarCiudadPorIdController,
    actualizarCiudadController
}



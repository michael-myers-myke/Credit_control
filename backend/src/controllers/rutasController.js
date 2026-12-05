
const {
    crearRuta,
    listarRutas,
    listarRutasPorId,
    actualizarRuta
} = require('../models/rutasModel');

const { obtenerUsuarioPorId } = require('../models/userModel');


const crearRutaController = async (req, res) => {
    try {
        const { nombre, id_ciudad, cobrador_id } = req.body;

        if (!nombre || !id_ciudad || !cobrador_id) {
            return res.status(400).json({ msg: "Faltan datos obligatorios" });
        }

        const ciudadId = Number(id_ciudad);
        const cobradorId = Number(cobrador_id);

        const cobrador = await obtenerUsuarioPorId(cobradorId);

        const ruta = await crearRuta(nombre, ciudadId, cobradorId);

        return res.status(201).json(ruta);
    } catch (error) {
        if (error.code === '23503') {
            return res.status(400).json({ message: 'La ciudad indicada no existe' });
        }
        if (error.code === '23505') {
            return res.status(409).json({ message: 'Ya existe una ruta con ese nombre en esa ciudad' });
        }
        console.error('Error al crear ruta:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};




const listarRutasController = async (req, res) => {
    try {
        const rutas = await listarRutas();
        return res.status(200).json(rutas);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno del servidor" });
    }
}



const listarRutasPorIdController = async (req, res) => {
    try {
        const id = req.params.id
        const ruta = await listarRutasPorId(id);

        if (!ruta) {
            return res.status(400).json({ msg: "ruta no encontrada" });
        }
        return res.status(200).json(ruta);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno con el servidor" });
    }
}



const actualizarRutaController = async (req, res) => {
    try {
        const id = req.params.id;
        const { nombre } = req.body;

        if (!nombre) {
            return res.status(404).json({ msg: "Datos incompletos" });
        }

        const ruta = await actualizarRuta(id, nombre);

        return res.status(200).json(ruta);
    } catch (error) {
        res.status(500).json({ msg: "Ha ocurrido un error interno con el servidor" });
    }
}



module.exports = {
    crearRutaController,
    listarRutasController,
    listarRutasPorIdController,
    actualizarRutaController
}
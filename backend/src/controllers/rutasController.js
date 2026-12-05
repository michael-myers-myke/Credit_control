const { response } = require('express');
const { crearRuta } = require('../models/rutasModel');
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




module.exports = {
    crearRutaController
}
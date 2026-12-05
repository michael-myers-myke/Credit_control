const {
    crearCliente,
    listarClientes,
    listarClientesPorCobrador,
    obtenerClientePorId,
    obtenerClientePorIdYCobrador } = require('../models/clientesModel');

const { listarRutasPorId } = require('../models/rutasModel');


const crearClienteController = async (req, res) => {
    try {
        const { nombre, documento, telefono, ruta_id, direccion } = req.body;

        if (!nombre || !documento || !ruta_id || !direccion) {
            return res.status(400).json({ message: 'Datos incompletos obligatorios' });

        }


        const rutaId = Number(ruta_id);
        const ciudadId = Number(direccion.ciudad_id);
        if (!Number.isInteger(rutaId) || rutaId <= 0 ||
            !Number.isInteger(ciudadId) || ciudadId <= 0) {
            return res.status(400).json({ message: 'ruta_id y ciudad_id deben ser números válidos' });
        }

        const { latitud, longitud } = direccion;
        if (latitud !== undefined && (Number(latitud) < -90 || Number(latitud) > 90)) {
            return res.status(400).json({ message: 'La latitud debe estar entre -90 y 90' });
        }
        if (longitud !== undefined && (Number(longitud) < -180 || Number(longitud) > 180)) {
            return res.status(400).json({ message: 'La longitud debe estar entre -180 y 180' });
        }

        const ruta = await listarRutasPorId(rutaId);

        if (!ruta) {
            return res.status(400).json({ msg: "Esta ruta no existe" });
        }
        if (req.user.rol === 'cobrador' && ruta.cobrador_id !== req.user.id) {
            return res.status(403).json({ message: 'Esa ruta no te pertenece' });
        }

        const cliente = await crearCliente({
            nombre,
            documento,
            telefono,
            rutaId,
            creadoPor: req.user.id,
            direccion: { ...direccion, ciudad_id: ciudadId },
        });

        return res.status(201).json(cliente);


    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ message: 'Ya existe un cliente con ese documento' });
        }
        if (error.code === '23503') {
            return res.status(400).json({ message: 'La ruta o la ciudad indicada no existe' });
        }
        if (error.code === '22001') {
            return res.status(400).json({ message: 'Algún campo excede la longitud permitida' });
        }
        if (error.code === '22003') {
            return res.status(400).json({ message: 'Algún número está fuera de rango' });
        }
        console.error('Error al crear cliente:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



const listarClientesController = async (req, res) => {
    try {
        const clientes = req.user.rol === 'admin' ? await listarClientes() : await listarClientesPorCobrador(req.user.id);

        return res.status(200).json(clientes);
    } catch (error) {
        console.error('Error al listar clientes:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



const obtenerClienteController = async (req, res) => {
    try {
        const id = Number(req.params.id);
    
        const cliente = req.user.rol === 'admin'
            ? await obtenerClientePorId(id)
            : await obtenerClientePorIdYCobrador(id, req.user.id);

        // Para el cobrador, "no existe" y "es de otro" se ven igual: 404
        if (!cliente) {
            return res.status(404).json({ message: 'Cliente no encontrado' });
        }

        return res.status(200).json(cliente);
    } catch (error) {
        console.error('Error al obtener cliente:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



module.exports = {
    crearClienteController,
    listarClientesController,
    obtenerClienteController
};
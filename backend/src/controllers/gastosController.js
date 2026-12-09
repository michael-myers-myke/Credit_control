const { crearGasto, listarGastos } = require('../models/gastosModel');
const { esFechaValida, hoyColombia } = require('../utils/fechas');
const { listarRutasPorId } = require('../models/rutasModel');
const { diaCerrado } = require('../models/cierresModel');


const crearGastoController = async (req, res) => {
    try {
        const { ruta_id, descripcion, monto, categoria } = req.body;

        if (!ruta_id || !descripcion || !monto) {
            return res.status(400).json({ msg: "Faltan datos obligatorios" });
        }

        const rutaId = Number(ruta_id);
        const montoNum = Number(monto);

        if (!Number.isInteger(rutaId) || rutaId <= 0) {
            return res.status(400).json({ message: 'ruta_id debe ser un número válido' });
        }
        if (!Number.isFinite(montoNum) || montoNum <= 0) {
            return res.status(400).json({ message: 'El monto debe ser mayor que 0' });
        }
        if (Math.abs(montoNum * 100 - Math.round(montoNum * 100)) > 1e-6) {
            return res.status(400).json({ message: 'El monto admite máximo 2 decimales' });
        }

        const ruta = await listarRutasPorId(rutaId);

        if (!ruta) {
            return res.status(404).json({ msg: "Ruta no encontrada" });
        }
        if (req.user.rol === 'cobrador' && ruta.cobrador_id !== req.user.id) {
            return res.status(404).json({ msg: "Ruta no encontrada" });
        }


        const fecha = hoyColombia();

        if (await diaCerrado(rutaId, fecha)) {
            return res.status(409).json({msg: "El dia ya esta cerrado para esta  ruta"});
        }
   
        
        const gasto = await crearGasto({
            rutaId,
            usuarioId: req.user.id,
            descripcion,
            monto: montoNum,
            categoria,
            fecha
        });

        return res.status(201).json(gasto);

    } catch (error) {
        if (error.code === '22001') {
            return res.status(400).json({ message: 'Algún campo excede la longitud permitida' });
        }
        if (error.code === '23503') {
            return res.status(400).json({ message: 'La ruta indicada no existe' });
        }
        console.error('Error al crear gasto:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};


const listarGastosController = async (req, res) => {
    try {
        const { ruta_id, fecha } = req.query;

        let rutaId = null;
        if (ruta_id !== undefined) {
            rutaId = Number(ruta_id);
            if (!Number.isInteger(rutaId) || rutaId <= 0) {
                return res.status(400).json({ message: 'ruta_id debe ser un número válido' });
            }
        }
        if (fecha !== undefined && !esFechaValida(fecha)) {
            return res.status(400).json({ message: 'fecha debe tener formato YYYY-MM-DD' });
        }

        const gastos = await listarGastos({
            cobradorId: req.user.rol === 'admin' ? null : req.user.id,
            rutaId,
            fecha: fecha || null,
        });

        return res.status(200).json(gastos);
    } catch (error) {
        console.error('Error al listar gastos:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};




module.exports = {
    crearGastoController,
    listarGastosController
}
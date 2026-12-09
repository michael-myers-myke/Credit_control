const { crearMovimiento, listarMovimientos, calcularCaja } = require('../models/cajaModel');
const { listarRutasPorId } = require('../models/rutasModel');
const { esFechaValida, hoyColombia } = require('../utils/fechas');
const { diaCerrado } = require('../models/cierresModel');

const TIPOS_MOVIMIENTO = ['base_inicial', 'aporte', 'retiro', 'devolucion'];



const aCentavos = (valor) => Math.round(Number(valor) * 100);
const aTexto = (centavos) => (centavos / 100).toFixed(2);


const crearMovimientoController = async (req, res) => {
    try {
        const { ruta_id, tipo, monto, descripcion } = req.body;

        if (!ruta_id || !tipo || !monto) {
            return res.status(400).json({ msg: "Faltan Datos obligatorios" });
        }

        const rutaId = Number(ruta_id);
        const montoNum = Number(monto);

        if (!Number.isInteger(rutaId) || rutaId <= 0) {
            return res.status(400).json({ message: 'ruta_id debe ser un número válido' });
        }
        if (!TIPOS_MOVIMIENTO.includes(tipo)) {
            return res.status(400).json({ message: `tipo debe ser: ${TIPOS_MOVIMIENTO.join(', ')}` });
        }
        if (!Number.isFinite(montoNum) || montoNum <= 0) {
            return res.status(400).json({ message: 'El monto debe ser mayor que 0' });
        }
        if (Math.abs(montoNum * 100 - Math.round(montoNum * 100)) > 1e-6) {
            return res.status(400).json({ message: 'El monto admite máximo 2 decimales' });
        }

        const ruta = await listarRutasPorId(rutaId);
        if (!ruta) {
            return res.status(404).json({ msg: "No se encontro la ruta" });
        }

        const fecha = hoyColombia();

        if(await diaCerrado(rutaId, fecha)){
            return res.status(409).json({msg: "El dia esta cerrado para esta ruta"});
        }
        
        const movimiento = await crearMovimiento({
            rutaId,
            tipo,
            monto: montoNum,
            descripcion,
            usuarioId: req.user.id,
            fecha
        });

        return res.status(201).json(movimiento);

    } catch (error) {
        if (error.code === '22001') {
            return res.status(400).json({ message: 'Algún campo excede la longitud permitida' });
        }
        if (error.code === '23514') {
            return res.status(400).json({ message: 'Algún valor no cumple las reglas del movimiento' });
        }
        if (error.code === '23503') {
            return res.status(400).json({ message: 'La ruta indicada no existe' });
        }
        console.error('Error al crear movimiento:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



const listarMovimientosController = async (req, res) => {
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
            return res.status(400).json({ msg: "Fecha debe tener formato YYY-MM-DD" });
        }


        const movimientos = await listarMovimientos({
            cobradorId: req.user.rol === 'admin' ? null : req.user.id,
            rutaId,
            fecha: fecha || null
        });

        return res.status(200).json(movimientos);

    } catch (error) {
        console.error('Error al listar movimientos:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
}


const consultarCajaController = async (req, res) => {
    try {
        const { ruta_id, fecha } = req.query;

        const rutaId = Number(ruta_id);
        if (!Number.isInteger(rutaId) || rutaId <= 0) {
            return res.status(400).json({ message: 'ruta_id es obligatorio y debe ser válido' });
        }

        // Si no envían fecha, se usa hoy; no se permite una fecha futura
        const fechaConsulta = fecha || hoyColombia();
        if (!esFechaValida(fechaConsulta)) {
            return res.status(400).json({ message: 'fecha debe tener formato YYYY-MM-DD' });
        }
        if (fechaConsulta > hoyColombia()) {
            return res.status(400).json({ message: 'No se puede consultar una fecha futura' });
        }

        const ruta = await listarRutasPorId(rutaId);
        if (!ruta || (req.user.rol === 'cobrador' && ruta.cobrador_id !== req.user.id)) {
            return res.status(404).json({ message: 'Ruta no encontrada' });
        }

        const t = await calcularCaja(rutaId, fechaConsulta);

        // Suma en centavos enteros: exacta
        const cajaCentavos =
            aCentavos(t.movimientos) + aCentavos(t.cobrado_acum)
            - aCentavos(t.prestado_acum) - aCentavos(t.gastos_acum);

        const cajaDiaCentavos =
            aCentavos(t.cobrado_dia) - aCentavos(t.prestado_dia) - aCentavos(t.gastos_dia);

        return res.status(200).json({
            ruta: { id: ruta.id, nombre: ruta.nombre },
            fecha: fechaConsulta,
            caja_final: aTexto(cajaCentavos),
            caja_inicial: aTexto(cajaCentavos - cajaDiaCentavos),
            dia: {
                cobrado: t.cobrado_dia,
                prestado: t.prestado_dia,
                gastos: t.gastos_dia,
                neto: aTexto(cajaDiaCentavos),
            },
        });
    } catch (error) {
        console.error('Error al consultar caja:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

module.exports = {
    crearMovimientoController,
    listarMovimientosController,
    consultarCajaController
};
const { diaCerrado, crearCierre, reabrirCierre, listarCierres } = require('../models/cierresModel');
const { calcularCaja } = require('../models/cajaModel');
const { listarRutasPorId } = require('../models/rutasModel'); // tu nombre real
const { esFechaValida, hoyColombia } = require('../utils/fechas');

const aCentavos = (valor) => Math.round(Number(valor) * 100);
const aTexto = (centavos) => (centavos / 100).toFixed(2);

// Valida ruta + fecha + propiedad. Devuelve { ruta, fecha } o { error: {status, message} }
const validarRutaYFecha = async (req, { permitirTodas }) => {
    const rutaId = Number(req.body.ruta_id);
    if (!Number.isInteger(rutaId) || rutaId <= 0) {
        return { error: { status: 400, message: 'ruta_id es obligatorio y debe ser válido' } };
    }

    const fecha = req.body.fecha || hoyColombia();
    if (!esFechaValida(fecha)) {
        return { error: { status: 400, message: 'fecha debe tener formato YYYY-MM-DD' } };
    }
    if (fecha > hoyColombia()) {
        return { error: { status: 400, message: 'No se puede operar sobre una fecha futura' } };
    }

    const ruta = await listarRutasPorId(rutaId);
    const esDueno = ruta && ruta.cobrador_id === req.user.id;
    if (!ruta || (!permitirTodas && !esDueno)) {
        return { error: { status: 404, message: 'Ruta no encontrada' } };
    }

    return { ruta, fecha };
};

const cerrarDiaController = async (req, res) => {
    try {
        // El admin puede cerrar cualquier ruta; el cobrador solo las suyas
        const v = await validarRutaYFecha(req, { permitirTodas: req.user.rol === 'admin' });
        if (v.error) return res.status(v.error.status).json({ message: v.error.message });

        const { ruta, fecha } = v;

        if (await diaCerrado(ruta.id, fecha)) {
            return res.status(409).json({ message: 'Ese día ya está cerrado para esta ruta' });
        }

        // Reutiliza el cálculo de la caja: no se duplica el SQL
        const t = await calcularCaja(ruta.id, fecha);
        const cajaFinal =
            aCentavos(t.movimientos) + aCentavos(t.cobrado_acum)
            - aCentavos(t.prestado_acum) - aCentavos(t.gastos_acum);

        const cierre = await crearCierre({
            rutaId: ruta.id,
            fecha,
            cajaFinal: aTexto(cajaFinal),
            totalCobrado: t.cobrado_dia,
            totalPrestado: t.prestado_dia,
            totalGastos: t.gastos_dia,
            cerradoPor: req.user.id,   // del TOKEN
        });

        return res.status(201).json(cierre);
    } catch (error) {
        // Dos cierres simultáneos: el índice único parcial rechaza el segundo
        if (error.code === '23505') {
            return res.status(409).json({ message: 'Ese día ya está cerrado para esta ruta' });
        }
        console.error('Error al cerrar día:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

const reabrirDiaController = async (req, res) => {
    try {
        const v = await validarRutaYFecha(req, { permitirTodas: true }); // solo admin llega aquí
        if (v.error) return res.status(v.error.status).json({ message: v.error.message });

        const reabierto = await reabrirCierre({
            rutaId: v.ruta.id,
            fecha: v.fecha,
            reabiertoPor: req.user.id,
        });

        if (!reabierto) {
            return res.status(404).json({ message: 'No hay un cierre vigente para esa ruta y fecha' });
        }

        return res.status(200).json(reabierto);
    } catch (error) {
        console.error('Error al reabrir día:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

const listarCierresController = async (req, res) => {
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

        const cierres = await listarCierres({
            cobradorId: req.user.rol === 'admin' ? null : req.user.id,
            rutaId,
            fecha: fecha || null,
        });

        return res.status(200).json(cierres);
    } catch (error) {
        console.error('Error al listar cierres:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};

module.exports = { cerrarDiaController, reabrirDiaController, listarCierresController };
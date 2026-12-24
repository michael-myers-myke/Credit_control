const { saldoFinalCentavos } = require('../utils/saldoCaja');
const {
    listarMovimientos,
    calcularCaja
} = require('../models/cajaModel');

const {
    registrarMovimiento
} = require('../services/cajaService');

const {
    listarRutasPorId
} = require('../models/rutasModel');

const {
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    aCentavos,
    aTexto
} = require('../utils/dinero');




const crearMovimientoController = async (req, res) => {

    try {

        const {
            ruta_id,
            tipo,
            monto,
            descripcion
        } = req.body ?? {};

        if (
            ruta_id == null ||
            tipo == null ||
            monto == null
        ) {
            return res.status(400).json({
                message: 'Faltan datos obligatorios'
            });
        }

        if (
            !['number', 'string'].includes(typeof ruta_id) ||
            !/^\d+$/.test(String(ruta_id))
        ) {
            return res.status(400).json({
                message: 'ruta_id debe ser un número válido'
            });
        }

        const movimiento = await registrarMovimiento({
            rutaId: Number(ruta_id),
            usuarioId: req.user.id,
            tipo,
            monto,
            descripcion,
            fechaHistorica: req.body.fecha_historica,
            revision: req.body.revision
        });

        return res.status(201).json(movimiento);

    } catch (error) {

        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        if (error.code === '22001') {
            return res.status(400).json({
                message: 'Algún campo excede la longitud permitida'
            });
        }

        if (
            error.code === '23514' ||
            error.code === '22003'
        ) {
            return res.status(400).json({
                message: 'Algún valor no cumple las reglas del movimiento'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'La ruta o el usuario indicado no existe'
            });
        }

        if (
            error.code === '40P01' ||
            error.code === '40001'
        ) {
            return res.status(409).json({
                message: 'Existe una operación concurrente. Intenta nuevamente'
            });
        }

        if (
            error.code === '23505' &&
            error.constraint === 'uq_caja_base_inicial_ruta'
        ) {
            return res.status(409).json({
                message:
                    'La ruta ya tiene una base inicial. Registra un aporte para incrementar la caja'
            });
        }

        console.error(
            'Error al crear movimiento:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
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
            return res.status(400).json({
                message: 'ruta_id es obligatorio y debe ser válido'
            });
        }

        const fechaConsulta = fecha || hoyColombia();

        if (!esFechaValida(fechaConsulta)) {
            return res.status(400).json({
                message: 'fecha debe tener formato YYYY-MM-DD'
            });
        }

        if (fechaConsulta > hoyColombia()) {
            return res.status(400).json({
                message: 'No se puede consultar una fecha futura'
            });
        }

        const ruta = await listarRutasPorId(rutaId);

        if (
            !ruta ||
            (
                req.user.rol === 'cobrador' &&
                ruta.cobrador_id !== req.user.id
            )
        ) {
            return res.status(404).json({
                message: 'Ruta no encontrada'
            });
        }

        const t = await calcularCaja(
            rutaId,
            fechaConsulta
        );

        // Calcular saldo acumulado
        const cajaCentavos = saldoFinalCentavos(t);

        // Calcular neto completo del día
        const cajaDiaCentavos =
            aCentavos(t.movimientos_dia)
            + aCentavos(t.cobrado_dia)
            - aCentavos(t.prestado_dia)
            - aCentavos(t.gastos_dia);

        // Saldo acumulado hasta el día anterior
        const cajaInicialCentavos =
            cajaCentavos - cajaDiaCentavos;

        return res.status(200).json({

            ruta: {
                id: ruta.id,
                nombre: ruta.nombre
            },

            fecha: fechaConsulta,

            caja_final: aTexto(cajaCentavos),

            caja_inicial: aTexto(cajaInicialCentavos),

            dia: {
                movimientos: aTexto(
                    aCentavos(t.movimientos_dia)
                ),
                cobrado: t.cobrado_dia,
                prestado: t.prestado_dia,
                gastos: t.gastos_dia,
                neto: aTexto(cajaDiaCentavos)
            }

        });

    } catch (error) {

        console.error(
            'Error al consultar caja:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};


module.exports = {
    crearMovimientoController,
    listarMovimientosController,
    consultarCajaController
};

const { saldoFinalCentavos, validarImportesRevisados } = require('../utils/saldoCaja');
const { ErrorNegocio } = require('../utils/errores');

const {
    diaCerrado,
    crearCierre,
    reabrirCierre,
    existenCierresPosteriores
} = require('../models/cierresModel');

const {
    calcularCaja
} = require('../models/cajaModel');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    bloquearUsuarioYRuta
} = require('../utils/contextoFinanciero');

const {
    aCentavos,
    aTexto
} = require('../utils/dinero');

const {
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');


// Validar fecha de operación
const validarFechaOperacion = (fecha) => {

    const hoy = hoyColombia();

    const fechaOperacion = fecha ?? hoy;

    if (
        typeof fechaOperacion !== 'string' ||
        !esFechaValida(fechaOperacion)
    ) {
        throw new ErrorNegocio(
            'fecha debe tener formato YYYY-MM-DD',
            400
        );
    }

    if (fechaOperacion > hoy) {
        throw new ErrorNegocio(
            'No se puede operar sobre una fecha futura',
            400
        );
    }

    return fechaOperacion;

};


// Cerrar día
const cerrarDiaService = async ({
    rutaId,
    usuarioId,
    fecha,
    revision
}) => {

    return ejecutarTransaccion(async (client) => {

        // Bloquear usuario y ruta
        const { usuario, ruta } =
            await bloquearUsuarioYRuta({
                usuarioId,
                rutaId,
                rolesPermitidos: ['admin', 'cobrador'],
                client
            });

        const fechaOperacion =
            validarFechaOperacion(fecha);

        // Validar cierre duplicado
        if (await diaCerrado(
            ruta.id,
            fechaOperacion,
            client
        )) {
            throw new ErrorNegocio(
                'Ese día ya está cerrado para esta ruta',
                409
            );
        }

        // Calcular caja con la misma conexión
        const totales = await calcularCaja(
            ruta.id,
            fechaOperacion,
            client
        );

        const cajaFinalCentavos = saldoFinalCentavos(totales);
        if (revision !== undefined) {
            validarImportesRevisados(revision, {
                caja_final: cajaFinalCentavos,
                movimientos: aCentavos(totales.movimientos_dia),
                cobrado: aCentavos(totales.cobrado_dia),
                prestado: aCentavos(totales.prestado_dia),
                gastos: aCentavos(totales.gastos_dia)
            });
        }

        // Registrar cierre
        const cierre = await crearCierre(
            {
                rutaId: ruta.id,
                fecha: fechaOperacion,
                cajaFinal: aTexto(cajaFinalCentavos),
                totalCobrado: totales.cobrado_dia,
                totalPrestado: totales.prestado_dia,
                totalGastos: totales.gastos_dia,
                cerradoPor: usuario.id
            },
            client
        );

        if (!cierre) {
            throw new ErrorNegocio(
                'No fue posible registrar el cierre',
                409
            );
        }

        return cierre;

    });

};


// Reabrir día

// Reabrir día
const reabrirDiaService = async ({
    rutaId,
    usuarioId,
    fecha
}) => {

    return ejecutarTransaccion(async (client) => {

        // Solo administrador activo
        const { usuario, ruta } =
            await bloquearUsuarioYRuta({
                usuarioId,
                rutaId,
                rolesPermitidos: ['admin'],
                client
            });

        const fechaOperacion =
            validarFechaOperacion(fecha);

        // Verificar que exista un cierre vigente
        if (!await diaCerrado(
            ruta.id,
            fechaOperacion,
            client
        )) {
            throw new ErrorNegocio(
                'No hay un cierre vigente para esa ruta y fecha',
                404
            );
        }

        // RF-03: Proteger cierres posteriores
        const tieneCierresPosteriores =
            await existenCierresPosteriores(
                ruta.id,
                fechaOperacion,
                client
            );

        if (tieneCierresPosteriores) {
            throw new ErrorNegocio(
                'No puedes reabrir este cierre porque existen cierres contables posteriores vigentes',
                409
            );
        }

        // Actualizar el cierre en PostgreSQL
        const cierre = await reabrirCierre(
            {
                rutaId: ruta.id,
                fecha: fechaOperacion,
                reabiertoPor: usuario.id
            },
            client
        );

        if (!cierre) {
            throw new ErrorNegocio(
                'No fue posible reabrir el cierre',
                409
            );
        }

        return cierre;

    });

};



module.exports = {
    cerrarDiaService,
    reabrirDiaService
};

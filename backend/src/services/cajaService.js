
const { ErrorNegocio } = require('../utils/errores');

const {
    crearMovimiento,
    existeBaseInicial
} = require('../models/cajaModel');

const {
    validarMontoPositivo,
    aTexto
} = require('../utils/dinero');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    bloquearContextoFinanciero
} = require('../utils/contextoFinanciero');

const {
    validarImportesRevisados,
    obtenerSaldoCajaCentavos,
    validarSaldoDisponible
} = require('../utils/saldoCaja');


const { esFechaValida } = require('../utils/fechas');
const { existenCierresDesdeFecha } = require('../models/cierresModel');

const TIPOS_MOVIMIENTO = [
    'base_inicial',
    'aporte',
    'retiro'
];


const registrarMovimiento = async ({
    rutaId,
    usuarioId,
    tipo,
    monto,
    descripcion,
    fechaHistorica,
    revision
}) => {

    // Impedir devoluciones directas
    if (tipo === 'devolucion') {
        throw new ErrorNegocio(
            'Las devoluciones de créditos deben realizarse mediante el procedimiento autorizado',
            409
        );
    }

    // Validar tipo de movimiento
    if (!TIPOS_MOVIMIENTO.includes(tipo)) {
        throw new ErrorNegocio(
            `tipo debe ser: ${TIPOS_MOVIMIENTO.join(', ')}`,
            400
        );
    }

    // Validar descripción
    if (
        descripcion != null &&
        typeof descripcion !== 'string'
    ) {
        throw new ErrorNegocio(
            'La descripción debe ser un texto válido',
            400
        );
    }

    const descripcionNormalizada =
        descripcion?.trim() || null;

    const montoCentavos =
        validarMontoPositivo(monto);

    return ejecutarTransaccion(async (client) => {

        // Bloquear usuario y ruta
        const { usuario, ruta, fecha: hoy } =
            await bloquearContextoFinanciero({
                usuarioId,
                rutaId,
                rolesPermitidos: ['admin'],
                client
            });

        const fecha = fechaHistorica === undefined ? hoy : fechaHistorica;
        if (fechaHistorica !== undefined) {
            if (!esFechaValida(fecha) || fecha >= hoy || tipo === 'retiro' ||
                revision?.fecha !== fecha || !descripcionNormalizada) {
                throw new ErrorNegocio('Revisa la fecha, el motivo y el saldo del ingreso histórico', 400);
            }
            if (await existenCierresDesdeFecha(ruta.id, fecha, client)) {
                throw new ErrorNegocio('El ingreso afecta cierres contables vigentes', 409);
            }
        }

        // RF-01: Base inicial única
        if (tipo === 'base_inicial') {

            const existe = await existeBaseInicial(
                ruta.id,
                client
            );

            if (existe) {
                throw new ErrorNegocio(
                    'La ruta ya tiene una base inicial. Registra un aporte para incrementar la caja',
                    409
                );
            }
        }

        // RF-02: Impedir retiros sin fondos
        let disponible;
        if (tipo === 'retiro') {

            disponible = await validarSaldoDisponible({
                rutaId: ruta.id,
                fecha,
                montoCentavos,
                client
            });
        }

        // Los clientes anteriores no enviaban el saldo revisado.
        if (revision !== undefined) {
            if (typeof revision?.fecha !== 'string') {
                throw new ErrorNegocio('Falta la fecha revisada', 400);
            }
            if (revision.fecha !== fecha) {
                throw new ErrorNegocio('La fecha cambió. Consulta la caja de hoy.', 409);
            }
            disponible ??= await obtenerSaldoCajaCentavos(ruta.id, fecha, client);
            validarImportesRevisados(revision, { caja_final: disponible });
        }

        // Registrar movimiento
        const movimiento = await crearMovimiento(
            {
                rutaId: ruta.id,
                usuarioId: usuario.id,
                tipo,
                monto: aTexto(montoCentavos),
                descripcion: descripcionNormalizada,
                fecha
            },
            client
        );

        if (!movimiento) {
            throw new ErrorNegocio(
                'No fue posible registrar el movimiento',
                409
            );
        }

        return movimiento;

    });
};


module.exports = {
    registrarMovimiento
};

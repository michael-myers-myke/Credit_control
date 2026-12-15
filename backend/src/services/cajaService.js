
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
    validarSaldoDisponible
} = require('../utils/saldoCaja');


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
    descripcion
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
        const { usuario, ruta, fecha } =
            await bloquearContextoFinanciero({
                usuarioId,
                rutaId,
                rolesPermitidos: ['admin'],
                client
            });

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
        if (tipo === 'retiro') {

            await validarSaldoDisponible({
                rutaId: ruta.id,
                fecha,
                montoCentavos,
                client
            });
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

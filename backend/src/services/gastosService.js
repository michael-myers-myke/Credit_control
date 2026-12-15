
const { ErrorNegocio } = require('../utils/errores');

const {
    crearGasto
} = require('../models/gastosModel');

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


const registrarGasto = async ({
    rutaId,
    usuarioId,
    descripcion,
    monto,
    categoria
}) => {

    if (
        typeof descripcion !== 'string' ||
        !descripcion.trim()
    ) {
        throw new ErrorNegocio(
            'La descripción del gasto es obligatoria',
            400
        );
    }

    const descripcionNormalizada =
        descripcion.trim();

    if (
        categoria != null &&
        typeof categoria !== 'string'
    ) {
        throw new ErrorNegocio(
            'La categoría debe ser un texto válido',
            400
        );
    }

    const categoriaNormalizada =
        categoria?.trim() || null;

    const montoCentavos =
        validarMontoPositivo(monto);

    return ejecutarTransaccion(async (client) => {

        // Bloquear usuario y ruta
        const { usuario, ruta, fecha } =
            await bloquearContextoFinanciero({
                usuarioId,
                rutaId,
                rolesPermitidos: ['admin', 'cobrador'],
                client
            });

        // Validar saldo disponible
        await validarSaldoDisponible({
            rutaId: ruta.id,
            fecha,
            montoCentavos,
            client
        });

        // Registrar gasto
        const gasto = await crearGasto(
            {
                rutaId: ruta.id,
                usuarioId: usuario.id,
                descripcion: descripcionNormalizada,
                monto: aTexto(montoCentavos),
                categoria: categoriaNormalizada,
                fecha
            },
            client
        );

        if (!gasto) {
            throw new ErrorNegocio(
                'No fue posible registrar el gasto',
                409
            );
        }

        return gasto;

    });
};


module.exports = {
    registrarGasto
};

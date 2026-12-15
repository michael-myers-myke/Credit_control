
const { ErrorNegocio } = require('./errores');

const {
    calcularCaja
} = require('../models/cajaModel');

const {
    aCentavos,
    aTexto
} = require('./dinero');


const obtenerSaldoCajaCentavos = async (
    rutaId,
    fecha,
    client
) => {

    const totales = await calcularCaja(
        rutaId,
        fecha,
        client
    );

    return (
        aCentavos(totales.movimientos)
        + aCentavos(totales.cobrado_acum)
        - aCentavos(totales.prestado_acum)
        - aCentavos(totales.gastos_acum)
    );
};


const validarSaldoDisponible = async ({
    rutaId,
    fecha,
    montoCentavos,
    client
}) => {

    const saldoCentavos =
        await obtenerSaldoCajaCentavos(
            rutaId,
            fecha,
            client
        );

    if (montoCentavos > saldoCentavos) {
        throw new ErrorNegocio(
            `Saldo insuficiente. Saldo disponible: ${aTexto(saldoCentavos)}`,
            409
        );
    }

    return saldoCentavos;
};


module.exports = {
    obtenerSaldoCajaCentavos,
    validarSaldoDisponible
};

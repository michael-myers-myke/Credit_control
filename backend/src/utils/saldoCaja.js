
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

    return saldoFinalCentavos(totales);
};

const saldoFinalCentavos = totales => (
    aCentavos(totales.movimientos)
    + aCentavos(totales.cobrado_acum)
    - aCentavos(totales.prestado_acum)
    - aCentavos(totales.gastos_acum)
);

// Comparar bajo el bloqueo de la ruta, sin confiar en el cálculo del navegador.
const validarImportesRevisados = (esperados, actuales) => {
    const campos = Object.keys(actuales);
    if (!campos.every(campo => typeof esperados?.[campo] === 'string' &&
        /^-?\d{1,30}(?:\.\d{1,2})?$/.test(esperados[campo]))) {
        throw new ErrorNegocio('Los importes revisados son inválidos o incompletos', 400);
    }
    if (campos.some(campo => aCentavos(esperados[campo]) !== actuales[campo])) {
        throw new ErrorNegocio(
            'La caja cambió. Actualiza y revisa los importes antes de confirmar.',
            409
        );
    }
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
    saldoFinalCentavos,
    validarImportesRevisados,
    obtenerSaldoCajaCentavos,
    validarSaldoDisponible
};

const { ErrorNegocio } = require('./errores');

const normalizarMonto = (monto) => {

    if (
        !['number', 'string'].includes(typeof monto) ||
        !/^\d{1,10}(\.\d{1,2})?$/.test(String(monto))
    ) {
        throw new ErrorNegocio(
            'El monto del pago no es válido',
            400
        );
    }

    const [entero, decimal = ''] =
        String(monto).split('.');

    const centavos =
        BigInt(entero) * 100n +
        BigInt(decimal.padEnd(2, '0'));

    if (
        centavos <= 0n ||
        centavos > 999999999999n
    ) {
        throw new ErrorNegocio(
            'El monto está fuera del rango permitido',
            400
        );
    }

    return centavos;
};


const coincidenDatosPago = (original, solicitud) => {

    return (
        original.cuota_id === solicitud.cuotaId &&
        normalizarMonto(original.monto) ===
            normalizarMonto(solicitud.monto) &&
        original.metodo_pago === solicitud.metodoPago
    );

};


module.exports = {
    normalizarMonto,
    coincidenDatosPago
};
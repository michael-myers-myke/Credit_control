const { ErrorNegocio } = require('./errores');


const aCentavos = (valor) => {

    const texto = String(valor);

    if (!/^-?\d+(\.\d{1,2})?$/.test(texto)) {
        throw new Error('Valor monetario inválido');
    }

    const negativo = texto.startsWith('-');

    const [entero, decimal = ''] = texto
        .replace('-', '')
        .split('.');

    const centavos =
        BigInt(entero) * 100n +
        BigInt(decimal.padEnd(2, '0'));

    return negativo ? -centavos : centavos;
};


const aTexto = (centavos) => {

    const negativo = centavos < 0n;

    const absoluto = negativo
        ? -centavos
        : centavos;

    const entero = absoluto / 100n;

    const decimal = (absoluto % 100n)
        .toString()
        .padStart(2, '0');

    return `${negativo ? '-' : ''}${entero}.${decimal}`;
};


const validarMontoPositivo = (monto) => {

    if (
        !['number', 'string'].includes(typeof monto) ||
        !/^\d{1,10}(\.\d{1,2})?$/.test(String(monto))
    ) {
        throw new ErrorNegocio(
            'El monto debe ser un valor monetario válido',
            400
        );
    }

    const centavos = aCentavos(monto);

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


module.exports = {
    aCentavos,
    aTexto,
    validarMontoPositivo
};
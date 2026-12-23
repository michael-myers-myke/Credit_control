const {
    aCentavos,
    aTexto
} = require('./dinero');


/**
 * Divide dos valores BigInt y redondea
 * al entero más cercano.
 *
 * El divisor debe ser positivo.
 * Los empates se redondean alejándose de cero.
 */
function dividir(n, d) {

    const absoluto = n < 0n
        ? -n
        : n;

    const redondeado =
        (absoluto + d / 2n) / d;

    return n < 0n
        ? -redondeado
        : redondeado;
}


/**
 * Calcula el capital promedio y el rendimiento
 * operativo de una ruta durante un período.
 *
 * @param {string} resultadoOperativo
 * Intereses recaudados menos gastos vigentes.
 *
 * @param {string} capitalDias
 * Suma de los saldos de capital pendiente
 * al cierre de cada día del período.
 *
 * @param {number} dias
 * Cantidad de días calendario del período.
 *
 * @returns {{
 *   capitalPromedio: string,
 *   rendimientoPorcentaje: string|null
 * }}
 */
function calcularRendimiento(
    resultadoOperativo,
    capitalDias,
    dias
) {

    if (
        !Number.isSafeInteger(dias) ||
        dias <= 0
    ) {
        throw new RangeError(
            'Duración inválida'
        );
    }

    const resultado = aCentavos(
        resultadoOperativo
    );

    const suma = aCentavos(
        capitalDias
    );

    if (suma < 0n) {
        throw new RangeError(
            'Capital acumulado negativo'
        );
    }

    const totalDias = BigInt(dias);

    return {

        capitalPromedio: aTexto(
            dividir(
                suma,
                totalDias
            )
        ),

        rendimientoPorcentaje: suma === 0n
            ? null
            : aTexto(
                dividir(
                    resultado * totalDias * 10000n,
                    suma
                )
            )
    };
}


module.exports = {
    calcularRendimiento
};
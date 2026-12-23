const {
    aCentavos,
    aTexto
} = require('./dinero');


/**
 * Distribuye 10.000 centésimas de punto porcentual
 * utilizando el método de restos mayores.
 *
 * Garantiza que los porcentajes sumen 100.00
 * cuando existe un total positivo.
 */
function repartir(partes) {

    const total = partes.reduce(
        (s, p) => s + p.valor,
        0n
    );

    if (!total) {

        return {
            total: '0.00',
            segmentos: []
        };
    }


    const cuotas = partes.map(
        ({ valor }, i) => ({

            i,

            puntos: valor * 10000n / total,

            resto: valor * 10000n % total

        })
    );


    let faltan = 10000n - cuotas.reduce(
        (s, q) => s + q.puntos,
        0n
    );


    const orden = [...cuotas].sort(
        (a, b) =>
            a.resto === b.resto
                ? a.i - b.i
                : a.resto > b.resto
                    ? -1
                    : 1
    );


    for (const cuota of orden) {

        if (!faltan) {
            break;
        }

        cuota.puntos++;

        faltan--;
    }


    const segmentos = partes.map(
        ({ valor, ...datos }, i) => ({

            ...datos,

            monto: aTexto(valor),

            porcentaje: aTexto(
                cuotas[i].puntos
            )

        })
    );


    return {
        total: aTexto(total),
        segmentos
    };
}


/**
 * Genera las distribuciones financieras
 * del período actual.
 */
function distribuirFinanzas(rutas) {

    let capital = 0n;

    let intereses = 0n;

    let gastos = 0n;

    let perdidas = 0n;

    const positivas = [];


    for (const {
        rutaId,
        nombre,
        actual
    } of rutas) {

        const c = aCentavos(
            actual.capitalRecuperado
        );

        const i = aCentavos(
            actual.interesesRecaudados
        );

        const g = aCentavos(
            actual.gastos
        );

        const resultado = aCentavos(
            actual.resultadoOperativo
        );


        // Validar la coherencia financiera.

        if (
            c < 0n ||
            i < 0n ||
            g < 0n ||
            resultado !== i - g ||
            aCentavos(actual.recaudado) !== c + i
        ) {

            throw new Error(
                'Resumen financiero inconsistente en ruta ' +
                rutaId
            );
        }


        capital += c;

        intereses += i;

        gastos += g;


        // Registrar resultados positivos.

        if (resultado > 0n) {

            positivas.push({
                rutaId,
                nombre,
                valor: resultado
            });
        }


        // Acumular las pérdidas como magnitud positiva.

        if (resultado < 0n) {

            perdidas -= resultado;
        }
    }


    // Ordenar rutas por resultado positivo.

    positivas.sort(
        (a, b) =>
            a.valor === b.valor
                ? a.rutaId - b.rutaId
                : a.valor > b.valor
                    ? -1
                    : 1
    );


    const neto = intereses - gastos;


    return {

        // Distribución del recaudo.

        recaudo: repartir([
            {
                clave: 'capitalRecuperado',
                valor: capital
            },
            {
                clave: 'interesesRecaudados',
                valor: intereses
            }
        ]),


        // Distribución de los intereses.

        intereses: {

            ...repartir([
                {
                    clave: 'gastosCubiertos',

                    valor: neto < 0n
                        ? intereses
                        : gastos
                },
                {
                    clave: 'resultadoPositivo',

                    valor: neto > 0n
                        ? neto
                        : 0n
                }
            ]),

            gastosTotales: aTexto(gastos),

            gastosSinCubrir: aTexto(
                neto < 0n
                    ? -neto
                    : 0n
            )
        },


        // Participación de las rutas positivas.

        rutasPositivas: repartir(positivas),


        // Pérdidas acumuladas entre las rutas.

        perdidasRutas: aTexto(perdidas),


        // Resultado operativo consolidado.

        resultadoOperativo: aTexto(neto)
    };
}


module.exports = {
    distribuirFinanzas
};
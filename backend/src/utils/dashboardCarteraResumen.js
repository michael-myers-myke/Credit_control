const {
    evaluarCredito
} = require('./dashboardCartera');

const {
    esFechaValida
} = require('./fechas');

const {
    aCentavos,
    aTexto
} = require('./dinero');


/**
 * Calcula un porcentaje con dos decimales
 * utilizando aritmética BigInt.
 */
function porcentaje(parte, total) {

    if (total === 0n) {
        return null;
    }

    return aTexto(
        (parte * 10000n + total / 2n) / total
    );
}


/**
 * Inicializa los acumuladores de cartera.
 */
function crearResumen() {

    return {

        creditosActivos: 0,

        creditosAlDia: 0,

        creditosEnMora: 0,

        cuotasEnMora: 0,

        capitalPendiente: 0n,

        saldoPendiente: 0n,

        montoVencido: 0n,

        rangos: {
            al_dia: 0,
            '1_7': 0,
            '8_15': 0,
            '16_30': 0,
            mas_30: 0
        }
    };
}


/**
 * Agrega un crédito activo a un resumen.
 */
function agregar(r, credito) {

    r.creditosActivos++;

    if (credito.estado === 'mora') {

        r.creditosEnMora++;

    } else {

        r.creditosAlDia++;
    }


    // Cada crédito pertenece a un único rango.

    r.rangos[credito.rango]++;


    // Acumular cuotas vencidas.

    r.cuotasEnMora += credito.cuotasEnMora;


    // Acumular importes financieros.

    r.capitalPendiente += aCentavos(
        credito.capitalPendiente
    );

    r.saldoPendiente += aCentavos(
        credito.saldoPendiente
    );

    r.montoVencido += aCentavos(
        credito.montoVencido
    );
}


/**
 * Convierte los acumuladores monetarios
 * y calcula los indicadores de morosidad.
 */
function finalizar(r) {

    return {

        ...r,

        capitalPendiente: aTexto(
            r.capitalPendiente
        ),

        saldoPendiente: aTexto(
            r.saldoPendiente
        ),

        montoVencido: aTexto(
            r.montoVencido
        ),

        morosidadPorCreditos: porcentaje(
            BigInt(r.creditosEnMora),
            BigInt(r.creditosActivos)
        ),

        morosidadPorMonto: porcentaje(
            r.montoVencido,
            r.saldoPendiente
        )
    };
}


/**
 * Valida identificadores y evita duplicados.
 */
function registrar(ids, id, tipo) {

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        ids.has(id)
    ) {

        throw new RangeError(
            'ID inválido o repetido de ' + tipo
        );
    }

    ids.add(id);
}


/**
 * Consolida la cartera general y por ruta.
 *
 * Recibe una fila por ruta con los créditos
 * exigibles a la fecha de corte.
 */
function consolidarCartera(filas, corte, alEvaluar) {

    if (!esFechaValida(corte)) {

        throw new RangeError(
            'Corte inválido'
        );
    }


    const idsRuta = new Set();

    const idsCredito = new Set();

    const general = crearResumen();


    const rutas = filas.map(({
        rutaId,
        nombre,
        creditos
    }) => {

        registrar(
            idsRuta,
            rutaId,
            'ruta'
        );


        if (!Array.isArray(creditos)) {

            throw new TypeError(
                'Se esperaba una lista de créditos'
            );
        }


        const resumen = crearResumen();


        for (const credito of creditos) {

            registrar(
                idsCredito,
                credito.creditoId,
                'crédito'
            );


            // Verificar que el crédito pertenezca
            // a la ruta que estamos evaluando.

            if (credito.rutaId !== rutaId) {

                throw new RangeError(
                    'Crédito de otra ruta'
                );
            }


            // Evaluar el crédito utilizando
            // el motor desarrollado en D6.1.

            const datos = evaluarCredito(
                credito,
                corte
            );

            alEvaluar?.(
                rutaId,
                credito.creditoId,
                datos.estado
            );


            // Excluir créditos completamente pagados.

            if (datos.estado === 'pagado') {
                continue;
            }


            // Acumular información de la ruta.

            agregar(
                resumen,
                datos
            );


            // Acumular información general.

            agregar(
                general,
                datos
            );
        }


        return {

            rutaId,

            nombre,

            resumen: finalizar(resumen)
        };
    });


    return {

        corte,

        general: finalizar(general),

        rutas
    };
}


module.exports = {
    consolidarCartera
};
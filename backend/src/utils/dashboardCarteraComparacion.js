const {
    consolidarCartera
} = require('./dashboardCarteraResumen');

const {
    aCentavos,
    aTexto
} = require('./dinero');


/**
 * Consolida la cartera y conserva internamente
 * el estado individual de cada crédito.
 */
function preparar({
    filas,
    corte
}) {

    const estados = new Map();

    const resumen = consolidarCartera(
        filas,
        corte,

        (rutaId, creditoId, estado) => {

            estados.set(
                creditoId,
                {
                    rutaId,
                    estado
                }
            );
        }
    );

    return {
        resumen,
        estados
    };
}


/**
 * Inicializa los indicadores de recuperación.
 */
function contadores() {

    return {

        puestosAlDia: 0,

        pagadosDesdeMora: 0,

        siguenEnMora: 0,

        entraronEnMora: 0,

        nuevosEnMora: 0,

        salieronSinPagoConfirmado: 0
    };
}


/**
 * Calcula las diferencias entre ambos cortes.
 */
function diferencias(
    a,
    b,
    cambios
) {

    const delta = campo =>

        a[campo] == null ||
        b[campo] == null

            ? null

            : aTexto(
                aCentavos(a[campo]) -
                aCentavos(b[campo])
            );


    return {

        creditosActivos:
            a.creditosActivos -
            b.creditosActivos,

        creditosAlDia:
            a.creditosAlDia -
            b.creditosAlDia,

        creditosEnMora:
            a.creditosEnMora -
            b.creditosEnMora,

        cuotasEnMora:
            a.cuotasEnMora -
            b.cuotasEnMora,

        capitalPendiente: delta(
            'capitalPendiente'
        ),

        saldoPendiente: delta(
            'saldoPendiente'
        ),

        montoVencido: delta(
            'montoVencido'
        ),

        morosidadCreditosPP: delta(
            'morosidadPorCreditos'
        ),

        morosidadMontoPP: delta(
            'morosidadPorMonto'
        ),

        cambios
    };
}


/**
 * Compara dos cortes históricos de cartera.
 *
 * Cada entrada contiene:
 * { corte, filas }
 */
function compararCartera(
    actual,
    anterior = null
) {

    const a = preparar(actual);


    // Comparación desactivada.

    if (!anterior) {

        return {

            actual: a.resumen,

            anterior: null,

            variacion: null
        };
    }


    const b = preparar(anterior);


    // Validar orden cronológico.

    if (actual.corte <= anterior.corte) {

        throw new RangeError(
            'Orden de cortes inválido'
        );
    }


    const previas = new Map(
        b.resumen.rutas.map(
            r => [
                r.rutaId,
                r.resumen
            ]
        )
    );


    const porRuta = new Map(
        a.resumen.rutas.map(
            r => [
                r.rutaId,
                contadores()
            ]
        )
    );


    // Verificar que ambos cortes
    // correspondan a las mismas rutas.

    if (
        previas.size !== porRuta.size ||

        [...porRuta.keys()].some(
            id => !previas.has(id)
        )
    ) {

        throw new RangeError(
            'Los cortes deben incluir las mismas rutas'
        );
    }


    const general = contadores();


    function contar(rutaId, clave) {

        general[clave]++;

        porRuta.get(rutaId)[clave]++;
    }


    // Evaluar créditos que estaban en mora.

    for (const [id, antes] of b.estados) {

        const hoy = a.estados.get(id);


        if (
            hoy &&
            hoy.rutaId !== antes.rutaId
        ) {

            throw new Error(
                'Cambio de ruta del crédito'
            );
        }


        if (antes.estado !== 'mora') {
            continue;
        }


        if (!hoy) {

            contar(
                antes.rutaId,
                'salieronSinPagoConfirmado'
            );

        } else if (hoy.estado === 'pagado') {

            contar(
                antes.rutaId,
                'pagadosDesdeMora'
            );

        } else if (hoy.estado === 'al_dia') {

            contar(
                antes.rutaId,
                'puestosAlDia'
            );

        } else {

            contar(
                antes.rutaId,
                'siguenEnMora'
            );
        }
    }


    // Identificar nuevos casos de mora.

    for (const [id, hoy] of a.estados) {

        if (hoy.estado !== 'mora') {
            continue;
        }


        const antes = b.estados.get(id);


        if (!antes) {

            contar(
                hoy.rutaId,
                'nuevosEnMora'
            );

        } else if (antes.estado !== 'mora') {

            contar(
                hoy.rutaId,
                'entraronEnMora'
            );
        }
    }


    return {

        actual: a.resumen,

        anterior: b.resumen,

        variacion: {

            general: diferencias(
                a.resumen.general,
                b.resumen.general,
                general
            ),

            rutas: a.resumen.rutas.map(
                ({
                    rutaId,
                    resumen
                }) => ({

                    rutaId,

                    ...diferencias(
                        resumen,
                        previas.get(rutaId),
                        porRuta.get(rutaId)
                    )
                })
            )
        }
    };
}


module.exports = {
    compararCartera
};
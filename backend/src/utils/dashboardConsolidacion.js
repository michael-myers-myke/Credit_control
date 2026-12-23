const {

    aCentavos,

    aTexto

} = require('./dinero');


const {

    esFechaValida

} = require('./fechas');


const {

    resumirRuta,

    distribuirRecaudo

} = require('./dashboardFinanzas');


const {

    resumirAnulaciones

} = require('./dashboardAnulaciones');


// ==========================================
// CONSOLIDAR PERIODO FINANCIERO
// ==========================================

function consolidarPeriodo(

    filas,

    {

        desde,

        hasta

    }

) {


    // ======================================
    // VALIDAR PERIODO
    // ======================================

    if (

        !esFechaValida(desde) ||

        !esFechaValida(hasta) ||

        desde > hasta

    ) {

        throw new RangeError(
            'Periodo inválido'
        );

    }


    // Evitar rutas duplicadas.

    const ids = new Set();


    // Evitar contabilizar un mismo crédito
    // en diferentes rutas o categorías.

    const creditosVistos = new Set();


    // ======================================
    // CONSOLIDACIÓN INDIVIDUAL POR RUTA
    // ======================================

    const rutas = filas.map(r => {


        const {

            rutaId,

            nombre,

            creditos,

            anulados

        } = r;


        // ==================================
        // VALIDAR IDENTIFICADOR DE RUTA
        // ==================================

        if (

            !Number.isInteger(rutaId) ||

            rutaId <= 0 ||

            ids.has(rutaId)

        ) {

            throw new Error(
                'Ruta inválida o repetida'
            );

        }


        ids.add(rutaId);


        // ==================================
        // VALIDAR PERTENENCIA DE CRÉDITOS
        // ==================================

        for (const c of [

            ...creditos,

            ...anulados

        ]) {


            const id = String(
                c.creditoId
            );


            if (

                c.rutaId !== rutaId ||

                creditosVistos.has(id)

            ) {

                throw new Error(
                    'Crédito repetido o de otra ruta'
                );

            }


            creditosVistos.add(id);

        }


        // ==================================
        // CONSOLIDAR PAGOS Y GASTOS
        // ==================================

        const pagos = resumirRuta(

            creditos,

            r.gastos

        );


        // ==================================
        // CONSOLIDAR ANULACIONES
        // ==================================

        const bajas = resumirAnulaciones(

            anulados,

            desde,

            hasta

        );


        // ==================================
        // INICIALIZAR CAPITAL
        // ==================================

        let desembolsado = aCentavos(

            bajas.desembolsado

        );


        let pendiente = aCentavos(

            bajas.capitalPendienteAlCorte

        );


        // ==================================
        // PROCESAR CRÉDITOS SIN ANULACIÓN
        // ==================================

        for (const c of creditos) {


            // Verificar consistencia temporal
            // y clasificación del crédito.

            if (

                c.estado === 'cancelado' ||

                !esFechaValida(
                    c.fechaDesembolso
                ) ||

                c.fechaDesembolso > hasta

            ) {

                throw new Error(
                    'Crédito fuera del periodo o mal clasificado'
                );

            }


            // Contabilizar exclusivamente
            // desembolsos del periodo.

            if (c.fechaDesembolso >= desde) {

                desembolsado += aCentavos(

                    c.capital

                );

            }


            // Calcular capital pendiente
            // al finalizar la fecha de corte.

            pendiente += aCentavos(

                distribuirRecaudo(c)
                    .capitalPendiente

            );

        }


        // ==================================
        // RESULTADO INDIVIDUAL DE LA RUTA
        // ==================================

        return {

            rutaId,

            nombre,

            resumen: {

                ...pagos,

                desembolsado: aTexto(
                    desembolsado
                ),

                capitalDevuelto:
                    bajas.capitalDevuelto,

                capitalPendienteAlCorte:
                    aTexto(pendiente)

            }

        };

    });


    // ======================================
    // AUSENCIA DE RUTAS
    // ======================================

    if (!rutas.length) {

        return {

            rutas,

            general: null

        };

    }


    // ======================================
    // CONSOLIDACIÓN GENERAL DEL NEGOCIO
    // ======================================

    const general = {};


    // Sumar los indicadores monetarios
    // de todas las rutas autorizadas.

    for (const clave of Object.keys(

        rutas[0].resumen

    )) {


        const total = rutas.reduce(

            (s, r) =>

                s + aCentavos(

                    r.resumen[clave]

                ),

            0n

        );


        general[clave] = aTexto(total);

    }


    // ======================================
    // RESULTADO FINAL
    // ======================================

    return {

        rutas,

        general

    };

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    consolidarPeriodo

};
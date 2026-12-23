const {

    aCentavos: cent,

    aTexto

} = require('./dinero');


const {

    consolidarPeriodo

} = require('./dashboardConsolidacion');


// ==========================================
// CONSOLIDACIÓN FINANCIERA CON CAJA
// ==========================================

function consolidarConCaja(

    filas,

    periodo

) {


    // ======================================
    // CONSOLIDACIÓN FINANCIERA EXISTENTE
    // ======================================

    const resultado = consolidarPeriodo(

        filas,

        periodo

    );


    // Usuario sin rutas disponibles.

    if (!resultado.general) {

        return resultado;

    }


    // ======================================
    // INDICADORES MONETARIOS DE CAJA
    // ======================================

    const campos = [

        'saldoInicial',

        'baseInicial',

        'aportes',

        'retiros',

        'movimientosNetos',

        'netoPeriodo',

        'saldoFinal'

    ];


    // ======================================
    // PROCESAR INDIVIDUALMENTE CADA RUTA
    // ======================================

    for (const [i, ruta] of resultado.rutas.entries()) {


        const c = filas[i].caja;

        const r = ruta.resumen;


        // ==================================
        // CALCULAR MOVIMIENTOS NETOS
        // ==================================

        const movimientos =

            cent(c.baseInicial)

            + cent(c.aportes)

            - cent(c.retiros)

            + cent(r.capitalDevuelto);


        // ==================================
        // CALCULAR NETO DEL PERIODO
        // ==================================

        const neto =

            movimientos

            + cent(r.recaudado)

            - cent(r.desembolsado)

            - cent(r.gastos);


        // Saldo acumulado obtenido mediante
        // la consulta PostgreSQL.

        const final = cent(

            c.saldoFinal

        );


        // ==================================
        // VALIDAR CONSISTENCIA FINANCIERA
        // ==================================

        if (

            cent(c.saldoInicial) + neto !== final

        ) {

            throw new Error(

                'Descuadre de Caja en ruta ' +

                ruta.rutaId

            );

        }


        // ==================================
        // RESULTADO INDIVIDUAL DE CAJA
        // ==================================

        ruta.caja = {

            saldoInicial: aTexto(

                cent(c.saldoInicial)

            ),


            baseInicial: aTexto(

                cent(c.baseInicial)

            ),


            aportes: aTexto(

                cent(c.aportes)

            ),


            retiros: aTexto(

                cent(c.retiros)

            ),


            movimientosNetos: aTexto(

                movimientos

            ),


            netoPeriodo: aTexto(

                neto

            ),


            saldoFinal: aTexto(

                final

            ),


            // Comparar con el cierre vigente
            // de la fecha final del periodo.

            diferenciaCierre:

                c.cierre === null

                    ? null

                    : aTexto(

                        final - cent(c.cierre)

                    )

        };

    }


    // ======================================
    // CONSOLIDAR CAJA GENERAL
    // ======================================

    resultado.caja = {};


    for (const campo of campos) {


        const suma = resultado.rutas.reduce(

            (s, r) =>

                s + cent(r.caja[campo]),

            0n

        );


        resultado.caja[campo] = aTexto(

            suma

        );

    }


    // ======================================
    // RESULTADO FINAL
    // ======================================

    return resultado;

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    consolidarConCaja

};
const {

    esFechaValida

} = require('./fechas');


const {

    aTexto,

    validarMontoPositivo

} = require('./dinero');


// ==========================================
// RESUMEN FINANCIERO DE ANULACIONES
// ==========================================

function resumirAnulaciones(

    filas,

    desde,

    hasta

) {


    // ======================================
    // VALIDAR PERIODO DE CONSULTA
    // ======================================

    if (

        !esFechaValida(desde) ||

        !esFechaValida(hasta) ||

        desde > hasta

    ) {

        throw new Error(
            'Periodo inválido'
        );

    }


    // Evitar contabilizar un mismo crédito
    // en más de una ocasión.

    const ids = new Set();


    // Las fechas deben llegar normalizadas
    // al formato YYYY-MM-DD.

    const enPeriodo = fecha =>

        fecha >= desde &&

        fecha <= hasta;


    // Acumuladores monetarios en centavos.

    let desembolsado = 0n;

    let devuelto = 0n;

    let pendiente = 0n;


    // ======================================
    // PROCESAR CRÉDITOS ANULADOS
    // ======================================

    for (const fila of filas) {


        const id = String(
            fila.creditoId
        );


        const {

            fechaDesembolso,

            tipoCancelacion,

            devolucion

        } = fila;


        // ==================================
        // VALIDAR IDENTIFICADOR
        // ==================================

        if (

            !/^[1-9]\d*$/.test(id) ||

            ids.has(id)

        ) {

            throw new Error(
                'Crédito inválido o repetido'
            );

        }


        ids.add(id);


        // ==================================
        // VALIDAR CONSISTENCIA DEL CRÉDITO
        // ==================================

        if (

            fila.estado !== 'cancelado' ||

            fila.tienePagos !== false ||

            !esFechaValida(fechaDesembolso)

        ) {

            throw new Error(
                'Anulación inconsistente'
            );

        }


        const capital = validarMontoPositivo(
            fila.capital
        );


        // ==================================
        // ERROR DE REGISTRO
        // ==================================

        // El desembolso nunca ocurrió.
        // Se excluye de los indicadores.

        if (

            tipoCancelacion === 'error_registro' &&

            devolucion === null

        ) {

            continue;

        }


        // ==================================
        // DEVOLUCIÓN COMPLETA
        // ==================================

        // Verificar que el movimiento de Caja
        // corresponde al crédito original.

        if (

            tipoCancelacion !== 'devolucion_completa' ||

            devolucion?.tipo !== 'devolucion' ||

            String(devolucion.credito_id) !== id ||

            !/^[1-9]\d*$/.test(
                String(fila.rutaId)
            ) ||

            String(devolucion.ruta_id) !==
                String(fila.rutaId) ||

            !esFechaValida(devolucion.fecha) ||

            devolucion.fecha < fechaDesembolso ||

            validarMontoPositivo(
                devolucion.monto
            ) !== capital

        ) {

            throw new Error(
                'Devolución inconsistente'
            );

        }


        // ==================================
        // CAPITAL DESEMBOLSADO
        // ==================================

        // Conservar el desembolso en su
        // periodo financiero original.

        if (enPeriodo(fechaDesembolso)) {

            desembolsado += capital;

        }


        // ==================================
        // CAPITAL DEVUELTO
        // ==================================

        // Contabilizar la devolución en la
        // fecha del movimiento de Caja.

        if (enPeriodo(devolucion.fecha)) {

            devuelto += capital;

        }


        // ==================================
        // CAPITAL PENDIENTE AL CORTE
        // ==================================

        // Si el dinero fue desembolsado,
        // pero aún no se había devuelto
        // al finalizar el periodo.

        if (

            fechaDesembolso <= hasta &&

            hasta < devolucion.fecha

        ) {

            pendiente += capital;

        }

    }


    // ======================================
    // RESULTADO FINANCIERO
    // ======================================

    return {

        desembolsado: aTexto(
            desembolsado
        ),

        capitalDevuelto: aTexto(
            devuelto
        ),

        capitalPendienteAlCorte: aTexto(
            pendiente
        )

    };

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    resumirAnulaciones

};
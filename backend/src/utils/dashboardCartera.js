const {
    aCentavos,
    aTexto
} = require('./dinero');

const {
    esFechaValida
} = require('./fechas');

const {
    distribuirRecaudo
} = require('./dashboardFinanzas');


/**
 * Clasifica la antigüedad de la mora
 * según los días calendario transcurridos.
 */
function rangoMora(dias) {

    if (dias === 0) {
        return 'al_dia';
    }

    if (dias <= 7) {
        return '1_7';
    }

    if (dias <= 15) {
        return '8_15';
    }

    if (dias <= 30) {
        return '16_30';
    }

    return 'mas_30';
}


/**
 * Evalúa un crédito exigible a la fecha de corte.
 *
 * Las cuotas deben incluir los pagos acumulados
 * hasta la fecha consultada.
 */
function evaluarCredito(
    {
        capital,
        cuotas
    },
    corte
) {

    if (!esFechaValida(corte)) {

        throw new RangeError(
            'Corte inválido'
        );
    }


    if (
        !Array.isArray(cuotas) ||
        !cuotas.length
    ) {

        throw new RangeError(
            'Crédito sin cuotas'
        );
    }


    let total = 0n;

    let pagado = 0n;

    let vencido = 0n;

    let cuotasEnMora = 0;

    let primera = null;


    const ids = new Set();


    for (const q of cuotas) {

        // Validar identificador de la cuota.

        if (
            q.cuotaId == null ||
            ids.has(String(q.cuotaId))
        ) {

            throw new RangeError(
                'Cuota sin ID o repetida'
            );
        }

        ids.add(
            String(q.cuotaId)
        );


        // Validar fecha de vencimiento.

        const fecha = q.fechaVencimiento;

        if (!esFechaValida(fecha)) {

            throw new RangeError(
                'Vencimiento inválido'
            );
        }


        // Convertir valores monetarios.

        const valor = aCentavos(
            q.valor
        );

        const abono = aCentavos(
            q.pagadoAlCorte
        );


        // Validar coherencia financiera.

        if (
            valor <= 0n ||
            abono < 0n ||
            abono > valor
        ) {

            throw new RangeError(
                'Importes de cuota inconsistentes'
            );
        }


        // Acumular el valor del crédito y sus pagos.

        total += valor;

        pagado += abono;


        // Identificar cuotas vencidas pendientes.

        if (
            fecha < corte &&
            abono < valor
        ) {

            vencido += valor - abono;

            cuotasEnMora++;


            // Conservar el vencimiento pendiente
            // más antiguo.

            if (
                !primera ||
                fecha < primera
            ) {

                primera = fecha;
            }
        }
    }


    // Aplicar la regla de capital primero.

    const {
        capitalPendiente
    } = distribuirRecaudo({

        capital,

        totalCredito: aTexto(total),

        pagadoAntes: '0.00',

        pagadoPeriodo: aTexto(pagado)
    });


    // Calcular los días calendario de mora.

    const diasMora = primera
        ? (
            Date.parse(corte) -
            Date.parse(primera)
        ) / 86400000
        : 0;


    const pagada = total === pagado;


    return {

        estado: pagada
            ? 'pagado'
            : diasMora
                ? 'mora'
                : 'al_dia',

        capitalPendiente,

        saldoPendiente: aTexto(
            total - pagado
        ),

        montoVencido: aTexto(
            vencido
        ),

        cuotasEnMora,

        diasMora,

        rango: pagada
            ? null
            : rangoMora(diasMora)
    };
}


module.exports = {
    evaluarCredito
};
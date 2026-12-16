
const {
    aCentavos,
    aTexto
} = require('./dinero');


// Adaptar resultados existentes al contrato de lectura
const formatearVistaPreviaCredito = ({
    clienteId,
    monto,
    tasaInteres,
    numCuotas,
    periodicidad,
    fechaDesembolso,
    cuotas
}) => {

    const totalCentavos = cuotas.reduce(

        (acumulado, cuota) =>

            acumulado + aCentavos(cuota.valor),

        0n

    );

    const montoCentavos = aCentavos(monto);


    return {

        cliente_id: clienteId,

        monto: aTexto(montoCentavos),

        tasa_interes: tasaInteres,

        intereses: aTexto(
            totalCentavos - montoCentavos
        ),

        total_credito: aTexto(totalCentavos),

        valor_cuota: cuotas[0]?.valor ?? null,

        num_cuotas: numCuotas,

        periodicidad,

        fecha_desembolso: fechaDesembolso,

        cuotas: cuotas.map(cuota => ({

            numero_cuota: cuota.numero,

            fecha_vencimiento:
                cuota.fechaVencimiento,

            valor: cuota.valor

        }))

    };

};


module.exports = {
    formatearVistaPreviaCredito
};

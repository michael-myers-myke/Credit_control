
// Construir el contrato de datos del crédito.
// Recibe información previamente validada por Zod.

export const construirCreditoPayload = ({
    clienteId,
    datos
}) => {

    return {

        cliente_id: Number(clienteId),

        monto: String(datos.monto),

        tasa_interes: String(datos.tasa_interes),

        num_cuotas: Number(datos.num_cuotas),

        periodicidad: datos.periodicidad,

        fecha_desembolso: datos.fecha_desembolso

    }

}

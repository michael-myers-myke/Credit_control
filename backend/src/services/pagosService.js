
const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');
const {
    obtenerCuotaParaPago,
    obtenerSaldoCuota,
    insertarPago,
    marcarCuotaPagada,
    contarCuotasNoPagadas,
    marcarCreditoPago,
} = require('../models/pagosModel');
const { diaCerrado } = require('../models/cierresModel');
const { hoyColombia } = require('../utils/fechas');


const aCentavos = (valor) => Math.round(Number(valor) * 100);


const registrarPago = async ({ cuotaId, monto, metodoPago, cobradorId, esAdmin }) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const cuota = await obtenerCuotaParaPago(client, cuotaId, esAdmin ? null : cobradorId);
        if (!cuota) {
            throw new ErrorNegocio('Cuota No encontrada', 404);
        }

        if(await diaCerrado(cuota.ruta_id, hoyColombia(), client)){
            throw new ErrorNegocio('El dia esta cerrado para esta ruta', 409);
        }

        if (['cancelado', 'pagado'].includes(cuota.estado_credito)) {
            throw new ErrorNegocio(`El crédito está ${cuota.estado_credito}`, 409);
        }
        if (cuota.estado === 'pagada') {
            throw new ErrorNegocio('La cuota ya está pagada', 409);
        }

        //Para validad que el monto no exceda lo que falta
        const saldoCentavos = aCentavos(await obtenerSaldoCuota(client, cuotaId));
        const montoCentavos = aCentavos(monto);

        if (montoCentavos > saldoCentavos) {
            throw new ErrorNegocio(
                `El monto excede el saldo de la cuota (${(saldoCentavos / 100).toFixed(2)})`,
                400
            );
        }

        //Registrar el pago
        const pago = await insertarPago(client, { cuotaId, rutaId: cuota.ruta_id, cobradorId, monto, metodoPago });


        const nuevoSaldoCentavos = saldoCentavos - montoCentavos;
        let estadoCuota = cuota.estado;
        let estadoCredito = cuota.estado_credito;

        if (nuevoSaldoCentavos === 0) {
            await marcarCuotaPagada(client, cuotaId);
            estadoCuota = 'pagada';

            //consultar si quedan cuotas sin pagar del credito
            const pendientes = await contarCuotasNoPagadas(client, cuota.credito_id);
            if (pendientes === 0) {
                await marcarCreditoPago(client, cuota.credito_id);
                estadoCredito = 'pagado';
            }
        }

        await client.query('COMMIT');

        return {
            pago,
            cuota: { id: cuotaId, saldo: (nuevoSaldoCentavos / 100).toFixed(2), estado: estadoCuota },
            credito: { id: cuota.credito_id, estado: estadoCredito },
        };

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};


module.exports = { registrarPago };
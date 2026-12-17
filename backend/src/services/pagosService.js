
const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');
const {
    obtenerContextoCuota,
    obtenerCuotaParaActualizar,
    obtenerSaldoCuota,
    insertarPago,
    marcarCuotaPagada,
    contarCuotasNoPagadas,
    marcarCreditoPago,
    obtenerPagoPorIdempotencia
} = require('../models/pagosModel');


const {
    validarClaveIdempotencia
} = require('../utils/idempotencia');

const {
    normalizarMonto,
    coincidenDatosPago
} = require('../utils/pagoOperacion');


const { diaCerrado } = require('../models/cierresModel');

const {
    obtenerUsuarioParaActualizar
} = require('../models/userModel');

const {
    obtenerRutaParaActualizar
} = require('../models/rutasModel');

const {
    obtenerCreditoParaActualizar
} = require('../models/creditosModel');




const validarUsuarioPago = async (usuarioId, client) => {

    const usuario = await obtenerUsuarioParaActualizar(
        usuarioId,
        client
    );

    if (!usuario || !usuario.activo) {

        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );

    }

    if (!['admin', 'cobrador'].includes(usuario.rol)) {

        throw new ErrorNegocio(
            'No tienes permisos para registrar pagos',
            403
        );

    }

    return usuario;

};




const validarDatosPago = ({
    cuotaId,
    monto,
    metodoPago,
    cobradorId
}) => {

    if (
        !Number.isInteger(cuotaId) ||
        cuotaId <= 0 ||
        cuotaId > 2147483647
    ) {
        throw new ErrorNegocio(
            'El ID de la cuota no es válido',
            400
        );
    }

    if (
        !Number.isInteger(cobradorId) ||
        cobradorId <= 0 ||
        cobradorId > 2147483647
    ) {
        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );
    }

    if (
        !['efectivo', 'transferencia', 'otro'].includes(metodoPago)
    ) {
        throw new ErrorNegocio(
            'Método de pago no permitido',
            400
        );
    }

    return normalizarMonto(monto);

};



const bloquearContextoPago = async (
    cuotaId,
    usuario,
    client
) => {

    // 1. Obtener el contexto de la cuota
    const contexto = await obtenerContextoCuota(
        cuotaId,
        client
    );

    if (!contexto) {
        throw new ErrorNegocio(
            'Cuota no encontrada',
            404
        );
    }

    // 2. Bloquear la ruta
    const ruta = await obtenerRutaParaActualizar(
        contexto.ruta_id,
        client
    );

    if (!ruta) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    // Validar que el cobrador tenga acceso a la ruta
    if (
        usuario.rol === 'cobrador' &&
        ruta.cobrador_id !== usuario.id
    ) {
        throw new ErrorNegocio(
            'Cuota no encontrada',
            404
        );
    }

    // Validar que la ruta esté activa
    if (!ruta.activa) {
        throw new ErrorNegocio(
            'No puedes registrar pagos en una ruta inactiva',
            409
        );
    }

    // 3. Bloquear el crédito
    const credito = await obtenerCreditoParaActualizar(
        contexto.credito_id,
        client
    );

    if (!credito) {
        throw new ErrorNegocio(
            'Crédito no encontrado',
            404
        );
    }

    if (credito.ruta_id !== ruta.id) {
        throw new ErrorNegocio(
            'La ruta del crédito cambió. Intenta nuevamente',
            409
        );
    }

    // 4. Bloquear la cuota
    const cuota = await obtenerCuotaParaActualizar(
        cuotaId,
        client
    );

    if (!cuota) {
        throw new ErrorNegocio(
            'Cuota no encontrada',
            404
        );
    }

    if (cuota.credito_id !== credito.id) {
        throw new ErrorNegocio(
            'El crédito de la cuota cambió. Intenta nuevamente',
            409
        );
    }

    return {
        ruta,
        credito,
        cuota
    };
};


const aCentavos = (valor) => {

    const texto = String(valor);

    if (!/^-?\d+(\.\d{1,2})?$/.test(texto)) {
        throw new Error('Valor monetario inválido');
    }

    const negativo = texto.startsWith('-');

    const [entero, decimal = ''] = texto
        .replace('-', '')
        .split('.');

    const centavos =
        BigInt(entero) * 100n +
        BigInt(decimal.padEnd(2, '0'));

    return negativo ? -centavos : centavos;
};


const aTexto = (centavos) => {

    const signo = centavos < 0n ? '-' : '';

    const absoluto = centavos < 0n
        ? -centavos
        : centavos;

    return `${signo}${absoluto / 100n}.${String(
        absoluto % 100n
    ).padStart(2, '0')}`;
};


const fechaColombia = (instante) => {

    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(instante);

    const valores = Object.fromEntries(
        partes.map(({ type, value }) => [type, value])
    );

    return `${valores.year}-${valores.month}-${valores.day}`;
};




const recuperarPagoIdempotente = async (
    pago,
    datos,
    usuario,
    client
) => {

    const ruta = await obtenerRutaParaActualizar(
        pago.ruta_id,
        client
    );

    if (
        !ruta ||
        (
            usuario.rol === 'cobrador' &&
            ruta.cobrador_id !== usuario.id
        )
    ) {
        throw new ErrorNegocio(
            'Pago no encontrado',
            404
        );
    }

    if (!coincidenDatosPago(pago, datos)) {

        throw new ErrorNegocio(
            'La clave de idempotencia ya fue utilizada con datos diferentes',
            409
        );

    }

    const contexto = await obtenerContextoCuota(
        pago.cuota_id,
        client
    );

    if (
        !contexto ||
        contexto.ruta_id !== ruta.id
    ) {
        throw new ErrorNegocio(
            'El contexto del pago no es válido',
            409
        );
    }

    const credito = await obtenerCreditoParaActualizar(
        contexto.credito_id,
        client
    );

    const cuota = await obtenerCuotaParaActualizar(
        pago.cuota_id,
        client
    );

    if (
        !credito ||
        !cuota ||
        credito.ruta_id !== ruta.id ||
        cuota.credito_id !== credito.id
    ) {
        throw new ErrorNegocio(
            'No fue posible recuperar el contexto del pago',
            409
        );
    }

    const saldo = await obtenerSaldoCuota(
        client,
        cuota.id
    );

    return {
        pago,
        cuota: {
            id: cuota.id,
            saldo: aTexto(aCentavos(saldo)),
            estado: cuota.estado
        },
        credito: {
            id: credito.id,
            estado: credito.estado
        },
        reutilizado: true
    };

};



const registrarPago = async ({
    cuotaId,
    monto,
    metodoPago,
    cobradorId,
    idempotencyKey
}) => {

    const clave = validarClaveIdempotencia(
        idempotencyKey
    );

    // Validar los datos antes de abrir la transacción
    const montoCentavos = validarDatosPago({
        cuotaId,
        monto,
        metodoPago,
        cobradorId
    });

    const client = await pool.connect();

    let errorRollback;

    try {

        await client.query('BEGIN');

        // 1. Validar y bloquear al usuario
        const usuario = await validarUsuarioPago(
            cobradorId,
            client
        );

        // Recuperar una operación registrada previamente
        const pagoExistente =
            await obtenerPagoPorIdempotencia(
                usuario.id,
                clave,
                client
            );

        if (pagoExistente) {

            const resultado =
                await recuperarPagoIdempotente(
                    pagoExistente,
                    {
                        cuotaId,
                        monto,
                        metodoPago
                    },
                    usuario,
                    client
                );

            await client.query('COMMIT');

            return resultado;

        }

        // 2. Bloquear ruta, crédito y cuota
        const { ruta, credito, cuota } =
            await bloquearContextoPago(
                cuotaId,
                usuario,
                client
            );

        // 3. Generar la fecha de la operación
        const fechaPago = new Date();

        const fechaOperacion =
            fechaColombia(fechaPago);

        // 4. Validar estado del crédito
        if (!['activo', 'mora'].includes(credito.estado)) {
            throw new ErrorNegocio(
                `El crédito está ${credito.estado}`,
                409
            );
        }

        // 5. Validar estado de la cuota
        if (!['pendiente', 'mora'].includes(cuota.estado)) {
            throw new ErrorNegocio(
                `La cuota está ${cuota.estado}`,
                409
            );
        }

        // Validar fecha del desembolso
        if (credito.fecha_desembolso > fechaOperacion) {
            throw new ErrorNegocio(
                'El crédito tiene una fecha de desembolso futura',
                409
            );
        }

        // 6. Validar cierre contable
        if (
            await diaCerrado(
                ruta.id,
                fechaOperacion,
                client
            )
        ) {
            throw new ErrorNegocio(
                'El día está cerrado para esta ruta',
                409
            );
        }

        // 7. Consultar saldo pendiente
        const saldoCentavos = aCentavos(
            await obtenerSaldoCuota(
                client,
                cuota.id
            )
        );

        if (saldoCentavos <= 0n) {
            throw new ErrorNegocio(
                'La cuota no tiene saldo pendiente',
                409
            );
        }

        if (montoCentavos > saldoCentavos) {
            throw new ErrorNegocio(
                `El monto excede el saldo de la cuota (${aTexto(saldoCentavos)})`,
                400
            );
        }

        // 8. Registrar el pago
        const pago = await insertarPago(client, {
            cuotaId: cuota.id,
            rutaId: ruta.id,
            cobradorId: usuario.id,
            monto: aTexto(montoCentavos),
            metodoPago,
            fechaPago,
            idempotencyKey: clave
        });

        if (!pago) {
            throw new ErrorNegocio(
                'No fue posible registrar el pago',
                409
            );
        }

        // Calcular el nuevo saldo
        const nuevoSaldoCentavos =
            saldoCentavos - montoCentavos;

        let estadoCuota = cuota.estado;
        let estadoCredito = credito.estado;

        // 9. Actualizar cuota si fue pagada completamente
        if (nuevoSaldoCentavos === 0n) {

            const cuotaActualizada =
                await marcarCuotaPagada(
                    client,
                    cuota.id
                );

            if (!cuotaActualizada) {
                throw new ErrorNegocio(
                    'No fue posible actualizar la cuota',
                    409
                );
            }

            estadoCuota = cuotaActualizada.estado;

            // Consultar cuotas pendientes del crédito
            const pendientes =
                await contarCuotasNoPagadas(
                    client,
                    credito.id
                );

            // Actualizar crédito si todas están pagadas
            if (pendientes === 0) {

                const creditoActualizado =
                    await marcarCreditoPago(
                        client,
                        credito.id
                    );

                if (!creditoActualizado) {
                    throw new ErrorNegocio(
                        'No fue posible actualizar el crédito',
                        409
                    );
                }

                estadoCredito = creditoActualizado.estado;
            }
        }

        await client.query('COMMIT');

        return {
            pago,
            cuota: {
                id: cuota.id,
                saldo: aTexto(nuevoSaldoCentavos),
                estado: estadoCuota
            },
            credito: {
                id: credito.id,
                estado: estadoCredito
            },
            reutilizado: false
        };

    } catch (error) {

        try {

            await client.query('ROLLBACK');

        } catch (rollbackError) {

            errorRollback = rollbackError;

            console.error(
                'Error al revertir la transacción de pago:',
                rollbackError
            );
        }

        throw error;

    } finally {

        client.release(errorRollback);

    }
};




module.exports = { registrarPago };
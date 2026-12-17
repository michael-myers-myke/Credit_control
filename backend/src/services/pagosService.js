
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
    obtenerOperacionPago,
    crearOperacionPago,
    marcarOperacionRegistrada,
    marcarOperacionRechazada,
    descartarOperacionPago,
    crearOperacionHistoricaDescartada
} = require('../models/pagosOperacionesModel');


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


const validarSaldoEsperado = (
    saldoEsperado,
    montoCentavos
) => {

    const saldoCentavos = normalizarMonto(saldoEsperado);

    if (saldoCentavos < montoCentavos) {
        throw new ErrorNegocio(
            'El monto supera el saldo esperado',
            400
        );
    }

    return saldoCentavos;

};


const validarDatosOperacion = (
    operacion,
    datos
) => {

    const saldoCoincide =
        operacion.saldo_esperado === null

            ? (
                datos.saldoEsperado == null ||
                operacion.estado === 'registrada'
            )

            : (
                datos.saldoEsperado != null &&
                normalizarMonto(
                    operacion.saldo_esperado
                ) === normalizarMonto(
                    datos.saldoEsperado
                )
            );

    const coinciden =
        coincidenDatosPago(operacion, datos) &&
        saldoCoincide;

    if (!coinciden) {

        throw new ErrorNegocio(
            'La clave ya fue utilizada con datos diferentes',
            409,
            'IDEMPOTENCIA_CONFLICTO'
        );

    }

};


const validarEstadoOperacion = operacion => {

    if (operacion.estado === 'desactualizada') {

        throw new ErrorNegocio(
            'El saldo cambió. Verifica la operación y confirma un nuevo formulario',
            409,
            'OPERACION_DESACTUALIZADA'
        );

    }

    if (operacion.estado === 'descartada') {

        throw new ErrorNegocio(
            'La operación fue descartada administrativamente',
            409,
            'OPERACION_DESCARTADA'
        );

    }

    if (operacion.estado === 'rechazada') {

        throw new ErrorNegocio(
            'La operación requiere revisión administrativa',
            409,
            'OPERACION_RECHAZADA'
        );

    }

    if (operacion.estado !== 'pendiente') {

        throw new Error(
            'Inconsistencia en el estado de la operación'
        );

    }

};


const registrarPago = async ({
    cuotaId,
    monto,
    metodoPago,
    cobradorId,
    idempotencyKey,
    saldoEsperado
}) => {

    const clave = validarClaveIdempotencia(
        idempotencyKey
    );

    const montoCentavos = validarDatosPago({
        cuotaId,
        monto,
        metodoPago,
        cobradorId
    });

    const datos = {
        cuotaId,
        monto,
        metodoPago,
        saldoEsperado
    };

    const client = await pool.connect();

    let errorRollback;
    let transaccionAbierta = false;

    try {

        await client.query('BEGIN');

        transaccionAbierta = true;

        // 1. Bloquear al usuario propietario
        const usuario = await validarUsuarioPago(
            cobradorId,
            client
        );

        // 2. Consultar operación y pago existentes
        let operacion = await obtenerOperacionPago(
            usuario.id,
            clave,
            client
        );

        const pagoExistente =
            await obtenerPagoPorIdempotencia(
                usuario.id,
                clave,
                client
            );

        if (operacion) {
            validarDatosOperacion(operacion, datos);
        }

        // 3. Recuperar pagos previamente registrados
        if (pagoExistente) {

            if (
                !operacion ||
                operacion.estado !== 'registrada' ||
                operacion.pago_id !== pagoExistente.id
            ) {
                throw new Error(
                    'Inconsistencia en la operación registrada'
                );
            }

            const resultado =
                await recuperarPagoIdempotente(
                    pagoExistente,
                    datos,
                    usuario,
                    client
                );

            await client.query('COMMIT');

            transaccionAbierta = false;

            return resultado;

        }

        // 4. Impedir operaciones terminales
        if (operacion) {
            validarEstadoOperacion(operacion);
        }

        // 5. Validar saldo esperado
        const saldoEsperadoCentavos =
            validarSaldoEsperado(
                saldoEsperado,
                montoCentavos
            );

        // 6. Bloquear contexto financiero
        const { ruta, credito, cuota } =
            await bloquearContextoPago(
                cuotaId,
                usuario,
                client
            );

        // 7. Persistir operación
        if (!operacion) {

            operacion = await crearOperacionPago(
                client,
                {
                    usuarioId: usuario.id,
                    idempotencyKey: clave,
                    cuotaId,
                    monto: aTexto(montoCentavos),
                    metodoPago,
                    saldoEsperado: aTexto(
                        saldoEsperadoCentavos
                    )
                }
            );

        }

        await client.query(
            'SAVEPOINT registro_financiero'
        );

        let resultado;

        try {

            const fechaPago = new Date();

            const fechaOperacion =
                fechaColombia(fechaPago);

            // 8. Validar elegibilidad financiera bajo bloqueo.

            if (!ruta.activa) {

                throw new ErrorNegocio(
                    'No puedes registrar pagos en una ruta inactiva',
                    409,
                    'RUTA_INACTIVA'
                );

            }

            if (
                !['activo', 'mora', 'pagado'].includes(
                    credito.estado
                )
            ) {

                throw new ErrorNegocio(
                    `El crédito está ${credito.estado}`,
                    409,
                    'CREDITO_NO_EXIGIBLE'
                );

            }

            if (
                credito.fecha_desembolso >
                fechaOperacion
            ) {

                throw new ErrorNegocio(
                    'El crédito tiene desembolso futuro',
                    409,
                    'DESEMBOLSO_FUTURO'
                );

            }

            if (
                await diaCerrado(
                    ruta.id,
                    fechaOperacion,
                    client
                )
            ) {

                throw new ErrorNegocio(
                    'El día está cerrado para esta ruta',
                    409,
                    'DIA_CERRADO'
                );

            }


            // 9. Consultar el saldo real bajo bloqueo.

            const saldoCentavos = aCentavos(
                await obtenerSaldoCuota(
                    client,
                    cuota.id
                )
            );

            if (saldoCentavos < 0n) {

                throw new Error(
                    'Inconsistencia: la cuota tiene saldo negativo'
                );

            }

            if (
                saldoCentavos !==
                saldoEsperadoCentavos
            ) {

                throw new ErrorNegocio(
                    'El saldo de la cuota ha cambiado',
                    409,
                    'SALDO_DESACTUALIZADO',
                    {
                        saldo_actual: aTexto(
                            saldoCentavos
                        )
                    }
                );

            }

            if (
                !['activo', 'mora'].includes(
                    credito.estado
                )
            ) {

                throw new ErrorNegocio(
                    `El crédito está ${credito.estado}`,
                    409,
                    'CREDITO_NO_EXIGIBLE'
                );

            }

            if (
                !['pendiente', 'mora'].includes(
                    cuota.estado
                )
            ) {

                throw new ErrorNegocio(
                    `La cuota está ${cuota.estado}`,
                    409,
                    'CUOTA_NO_EXIGIBLE'
                );

            }

            if (saldoCentavos <= 0n) {

                throw new ErrorNegocio(
                    'La cuota no tiene saldo pendiente',
                    409,
                    'CUOTA_SIN_SALDO'
                );

            }

            if (montoCentavos > saldoCentavos) {

                throw new ErrorNegocio(
                    'El monto excede el saldo',
                    400,
                    'MONTO_EXCEDE_SALDO'
                );

            }

            // 10. Registrar pago
            const pago = await insertarPago(
                client,
                {
                    cuotaId: cuota.id,
                    rutaId: ruta.id,
                    cobradorId: usuario.id,
                    monto: aTexto(montoCentavos),
                    metodoPago,
                    fechaPago,
                    idempotencyKey: clave
                }
            );

            if (!pago) {
                throw new Error(
                    'No fue posible registrar el pago'
                );
            }

            const nuevoSaldoCentavos =
                saldoCentavos - montoCentavos;

            let estadoCuota = cuota.estado;

            let estadoCredito = credito.estado;

            // 11. Actualizar cuota y crédito
            if (nuevoSaldoCentavos === 0n) {

                const cuotaActualizada =
                    await marcarCuotaPagada(
                        client,
                        cuota.id
                    );

                if (!cuotaActualizada) {

                    throw new Error(
                        'No fue posible actualizar la cuota'
                    );

                }

                estadoCuota =
                    cuotaActualizada.estado;

                const pendientes =
                    await contarCuotasNoPagadas(
                        client,
                        credito.id
                    );

                if (pendientes === 0) {

                    const creditoActualizado =
                        await marcarCreditoPago(
                            client,
                            credito.id
                        );

                    if (!creditoActualizado) {

                        throw new Error(
                            'No fue posible actualizar el crédito'
                        );

                    }

                    estadoCredito =
                        creditoActualizado.estado;

                }

            }

            // 12. Confirmar operación
            const operacionRegistrada =
                await marcarOperacionRegistrada(
                    client,
                    operacion.id,
                    pago.id
                );

            if (!operacionRegistrada) {

                throw new Error(
                    'No fue posible confirmar la operación'
                );

            }

            resultado = {
                pago,
                cuota: {
                    id: cuota.id,
                    saldo: aTexto(
                        nuevoSaldoCentavos
                    ),
                    estado: estadoCuota
                },
                credito: {
                    id: credito.id,
                    estado: estadoCredito
                },
                reutilizado: false
            };

        } catch (error) {

            // Los errores inesperados provocan
            // rollback completo.
            if (!(error instanceof ErrorNegocio)) {
                throw error;
            }

            // Revertir cambios financieros.
            await client.query(
                'ROLLBACK TO SAVEPOINT registro_financiero'
            );

            const rechazada =
                await marcarOperacionRechazada(
                    client,
                    operacion.id,
                    error.codigo ?? 'RECHAZO_NEGOCIO'
                );

            if (!rechazada) {

                throw new Error(
                    'No fue posible persistir el rechazo'
                );

            }

            // Conservar únicamente el rechazo.
            await client.query('COMMIT');

            transaccionAbierta = false;

            throw error;

        }

        await client.query('COMMIT');

        transaccionAbierta = false;

        return resultado;

    } catch (error) {

        if (transaccionAbierta) {

            try {

                await client.query('ROLLBACK');

            } catch (rollbackError) {

                errorRollback = rollbackError;

                console.error(
                    'Error al revertir el pago:',
                    rollbackError
                );

            }

        }

        throw error;

    } finally {

        client.release(errorRollback);

    }

};



const resolverDescarteOperacion = async ({
    administradorId,
    usuarioId,
    idempotencyKey,
    cuotaId,
    monto,
    metodoPago,
    saldoEsperado,
    motivo
}) => {

    const clave = validarClaveIdempotencia(
        idempotencyKey
    );

    const montoCentavos = validarDatosPago({
        cuotaId,
        monto,
        metodoPago,
        cobradorId: usuarioId
    });

    if (
        typeof motivo !== 'string' ||
        motivo.trim().length < 10 ||
        motivo.trim().length > 500
    ) {

        throw new ErrorNegocio(
            'El motivo debe contener entre 10 y 500 caracteres',
            400
        );

    }

    if (
        !Number.isInteger(administradorId) ||
        administradorId <= 0 ||
        administradorId > 2147483647
    ) {

        throw new ErrorNegocio(
            'Administrador no autorizado',
            403
        );

    }

    const saldoCentavos =
        saldoEsperado == null

            ? null

            : validarSaldoEsperado(
                saldoEsperado,
                montoCentavos
            );

    const client = await pool.connect();

    let errorRollback;

    try {

        await client.query('BEGIN');

        // Bloquear usuarios en orden ascendente.
        const ids = [
            ...new Set([
                administradorId,
                usuarioId
            ])
        ].sort((a, b) => a - b);

        const usuarios = new Map();

        for (const id of ids) {

            const usuario =
                await obtenerUsuarioParaActualizar(
                    id,
                    client
                );

            usuarios.set(id, usuario);

        }

        const administrador =
            usuarios.get(administradorId);

        const propietario =
            usuarios.get(usuarioId);

        if (
            !administrador ||
            !administrador.activo ||
            administrador.rol !== 'admin'
        ) {

            throw new ErrorNegocio(
                'No tienes permisos para resolver operaciones',
                403
            );

        }

        if (!propietario) {

            throw new ErrorNegocio(
                'Usuario propietario no encontrado',
                404
            );

        }

        const pago =
            await obtenerPagoPorIdempotencia(
                usuarioId,
                clave,
                client
            );

        if (pago) {

            throw new ErrorNegocio(
                'La operación tiene un pago registrado',
                409,
                'OPERACION_REGISTRADA'
            );

        }

        let operacion =
            await obtenerOperacionPago(
                usuarioId,
                clave,
                client
            );

        if (operacion) {

            validarDatosOperacion(
                operacion,
                {
                    cuotaId,
                    monto,
                    metodoPago,
                    saldoEsperado
                }
            );

            if (operacion.estado === 'descartada') {

                await client.query('COMMIT');

                return operacion;

            }

            if (operacion.estado === 'registrada') {

                throw new Error(
                    'Inconsistencia en la operación'
                );

            }

            if (operacion.estado === 'desactualizada') {

                throw new ErrorNegocio(
                    'La operación ya está cerrada por saldo desactualizado',
                    409,
                    'OPERACION_DESACTUALIZADA'
                );

            }

        } else {

            const contexto =
                await obtenerContextoCuota(
                    cuotaId,
                    client
                );

            if (!contexto) {

                throw new ErrorNegocio(
                    'Cuota no encontrada',
                    404
                );

            }

            if (saldoCentavos === null) {

                const historicaDescartada =
                    await crearOperacionHistoricaDescartada(
                        client,
                        {
                            usuarioId,
                            idempotencyKey: clave,
                            cuotaId,
                            monto: aTexto(montoCentavos),
                            metodoPago,
                            administradorId,
                            motivo: motivo.trim()
                        }
                    );

                if (!historicaDescartada) {

                    throw new Error(
                        'No fue posible resolver la operación histórica'
                    );

                }

                await client.query('COMMIT');

                return historicaDescartada;

            }

            operacion = await crearOperacionPago(
                client,
                {
                    usuarioId,
                    idempotencyKey: clave,
                    cuotaId,
                    monto: aTexto(montoCentavos),
                    metodoPago,
                    saldoEsperado: aTexto(
                        saldoCentavos
                    )
                }
            );

        }

        const descartada =
            await descartarOperacionPago(
                client,
                {
                    operacionId: operacion.id,
                    administradorId,
                    motivo: motivo.trim()
                }
            );

        if (!descartada) {

            throw new ErrorNegocio(
                'No fue posible descartar la operación',
                409
            );

        }

        await client.query('COMMIT');

        return descartada;

    } catch (error) {

        try {

            await client.query('ROLLBACK');

        } catch (rollbackError) {

            errorRollback = rollbackError;

            console.error(
                'Error al revertir el descarte:',
                rollbackError
            );

        }

        throw error;

    } finally {

        client.release(errorRollback);

    }

};


module.exports = { registrarPago, resolverDescarteOperacion };
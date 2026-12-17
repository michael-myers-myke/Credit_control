const { ErrorNegocio } = require('../utils/errores');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    obtenerUsuarioParaActualizar
} = require('../models/userModel');

const {
    obtenerRutaParaActualizar
} = require('../models/rutasModel');

const {
    existenCierresDesdeFecha
} = require('../models/cierresModel');

const {
    validarSaldoDisponible
} = require('../utils/saldoCaja');

const {
    aCentavos
} = require('../utils/dinero');

const {
    hoyColombia
} = require('../utils/fechas');

const {
    normalizarId,
    normalizarDatosGasto,
    normalizarMotivo,
    coincidenDatosGasto,
    validarClaveIdempotencia
} = require('../utils/gastoOperacion');

const {
    crearGasto,
    obtenerGastoPorId,
    bloquearGasto,
    anularGasto
} = require('../models/gastosModel');

const {
    obtenerOperacion,
    crearOperacion,
    marcarRegistrada,
    marcarRechazada,
    marcarDescartada
} = require('../models/gastosOperacionesModel');


// ========================================
// VALIDACIONES COMPARTIDAS
// ========================================

const validarUsuario = (usuario, roles) => {

    if (!usuario || !usuario.activo) {

        throw new ErrorNegocio(
            'Usuario no autorizado',
            401,
            'USUARIO_NO_AUTORIZADO'
        );

    }

    if (!roles.includes(usuario.rol)) {

        throw new ErrorNegocio(
            'No tienes permisos para esta operación',
            403,
            'PERMISOS_INSUFICIENTES'
        );

    }
};


const validarRuta = (ruta, usuario) => {

    if (
        !ruta ||
        (
            usuario.rol === 'cobrador' &&
            ruta.cobrador_id !== usuario.id
        )
    ) {

        throw new ErrorNegocio(
            'Ruta no encontrada',
            404,
            'RUTA_NO_ENCONTRADA'
        );

    }
};


const validarCoincidencia = (operacion, datos) => {

    if (!coincidenDatosGasto(operacion, datos)) {

        throw new ErrorNegocio(
            'El UUID ya está asociado a otros datos',
            409,
            'IDEMPOTENCIA_INCOMPATIBLE'
        );

    }
};


const validarEstadoOperacion = (operacion) => {

    if (operacion.estado === 'descartada') {

        throw new ErrorNegocio(
            'La operación fue descartada',
            409,
            'OPERACION_DESCARTADA'
        );

    }

    if (operacion.estado === 'rechazada') {

        throw new ErrorNegocio(
            'La operación fue rechazada',
            409,
            'OPERACION_RECHAZADA',
            {
                codigo_rechazo:
                    operacion.codigo_rechazo
            }
        );

    }

    if (operacion.estado !== 'pendiente') {
        throw new Error('Estado de operación inesperado');
    }
};


// ========================================
// REGISTRO IDEMPOTENTE
// ========================================

const registrarGasto = async ({
    usuarioId,
    rutaId,
    descripcion,
    monto,
    categoria,
    fechaOperacion,
    idempotencyKey
}) => {

    usuarioId = normalizarId(usuarioId);

    const uuid = validarClaveIdempotencia(
        idempotencyKey
    );

    const datos = normalizarDatosGasto({
        rutaId,
        descripcion,
        monto,
        categoria,
        fechaOperacion
    });


    const resultado = await ejecutarTransaccion(
        async client => {

            // 1. Bloquear usuario.

            const usuario =
                await obtenerUsuarioParaActualizar(
                    usuarioId,
                    client
                );

            validarUsuario(
                usuario,
                ['admin', 'cobrador']
            );


            // 2. Consultar operación original.

            let operacion = await obtenerOperacion(
                usuarioId,
                uuid,
                client
            );

            if (operacion) {
                validarCoincidencia(operacion, datos);
            }


            // 3. Bloquear ruta.

            const ruta =
                await obtenerRutaParaActualizar(
                    datos.rutaId,
                    client
                );

            validarRuta(ruta, usuario);


            // 4. Recuperar resultado confirmado.
            // No requiere que la ruta siga activa
            // ni que el día continúe abierto.

            if (
                operacion &&
                operacion.estado === 'registrada'
            ) {

                const gasto = await obtenerGastoPorId(
                    operacion.gasto_id,
                    client
                );

                if (!gasto) {
                    throw new Error(
                        'Operación registrada sin gasto asociado'
                    );
                }

                return {
                    gasto,
                    reutilizado: true
                };

            }


            // 5. Validar o crear operación.

            if (operacion) {

                validarEstadoOperacion(operacion);

            } else {

                operacion = await crearOperacion({
                    usuarioId,
                    idempotencyKey: uuid,
                    ...datos
                }, client);

            }


            // 6. Separar persistencia de operación
            // de modificaciones financieras.

            await client.query(
                'SAVEPOINT registro_gasto'
            );

            try {

                if (!ruta.activa) {

                    throw new ErrorNegocio(
                        'La ruta está inactiva',
                        409,
                        'RUTA_INACTIVA'
                    );

                }


                if (
                    datos.fechaOperacion !== hoyColombia()
                ) {

                    throw new ErrorNegocio(
                        'La fecha de la operación ya no corresponde al día actual',
                        409,
                        'FECHA_OPERACION_DESACTUALIZADA'
                    );

                }


                if (
                    await existenCierresDesdeFecha(
                        ruta.id,
                        datos.fechaOperacion,
                        client
                    )
                ) {

                    throw new ErrorNegocio(
                        'Existe un cierre vigente para la fecha de operación o una fecha posterior',
                        409,
                        'DIA_CERRADO'
                    );

                }


                try {

                    await validarSaldoDisponible({
                        rutaId: ruta.id,
                        fecha: datos.fechaOperacion,
                        montoCentavos: aCentavos(datos.monto),
                        client
                    });

                } catch (error) {

                    if (
                        error instanceof ErrorNegocio &&
                        error.status === 409
                    ) {

                        throw new ErrorNegocio(
                            error.message,
                            409,
                            'SALDO_INSUFICIENTE'
                        );

                    }

                    throw error;

                }


                // 7. Registrar gasto.

                const gasto = await crearGasto({
                    rutaId: ruta.id,
                    usuarioId,
                    descripcion: datos.descripcion,
                    monto: datos.monto,
                    categoria: datos.categoria,
                    fecha: datos.fechaOperacion,
                    idempotencyKey: uuid
                }, client);

                if (!gasto) {
                    throw new Error(
                        'No fue posible insertar el gasto'
                    );
                }


                // 8. Confirmar operación.

                const registrada =
                    await marcarRegistrada(
                        operacion.id,
                        gasto.id,
                        client
                    );

                if (!registrada) {
                    throw new Error(
                        'No fue posible confirmar la operación'
                    );
                }

                await client.query(
                    'RELEASE SAVEPOINT registro_gasto'
                );

                return {
                    gasto,
                    reutilizado: false
                };


            } catch (error) {

                if (!(error instanceof ErrorNegocio)) {
                    throw error;
                }

                await client.query(
                    'ROLLBACK TO SAVEPOINT registro_gasto'
                );

                const rechazada =
                    await marcarRechazada(
                        operacion.id,
                        error.codigo || 'GASTO_RECHAZADO',
                        client
                    );

                if (!rechazada) {
                    throw new Error(
                        'No fue posible persistir el rechazo'
                    );
                }

                await client.query(
                    'RELEASE SAVEPOINT registro_gasto'
                );

                // Retornar el error permite que
                // ejecutarTransaccion haga COMMIT.

                return {
                    errorNegocio: error
                };

            }

        }
    );


    // Lanzar el rechazo después del COMMIT.

    if (resultado.errorNegocio) {
        throw resultado.errorNegocio;
    }

    return resultado;
};


// ========================================
// VERIFICAR OPERACIÓN PROPIA
// ========================================

const verificarOperacionGasto = async ({
    usuarioId,
    idempotencyKey
}) => {

    usuarioId = normalizarId(usuarioId);

    const uuid = validarClaveIdempotencia(
        idempotencyKey
    );

    return ejecutarTransaccion(async client => {

        const usuario =
            await obtenerUsuarioParaActualizar(
                usuarioId,
                client
            );

        validarUsuario(
            usuario,
            ['admin', 'cobrador']
        );

        const operacion = await obtenerOperacion(
            usuarioId,
            uuid,
            client
        );

        if (!operacion) {
            return {
                estado: 'no_verificable'
            };
        }


        if (operacion.estado === 'registrada') {

            const ruta =
                await obtenerRutaParaActualizar(
                    operacion.ruta_id,
                    client
                );

            // No revelar información histórica
            // de rutas que ya no están asignadas.

            if (
                !ruta ||
                (
                    usuario.rol === 'cobrador' &&
                    ruta.cobrador_id !== usuario.id
                )
            ) {

                return {
                    estado: 'registrada',
                    acceso_gasto: false,
                    operacion: {
                        usuario_id: usuarioId,
                        idempotency_key: uuid,
                        estado: 'registrada'
                    }
                };

            }

            const gasto = await obtenerGastoPorId(
                operacion.gasto_id,
                client
            );

            if (!gasto) {
                throw new Error(
                    'Operación registrada sin gasto'
                );
            }

            return {
                estado: 'registrada',
                acceso_gasto: true,
                operacion,
                gasto
            };

        }

        return {
            estado: operacion.estado,
            operacion
        };

    });
};


// ========================================
// DESCARTE ADMINISTRATIVO
// ========================================

const descartarOperacionGasto = async ({
    administradorId,
    usuarioId,
    idempotencyKey,
    rutaId,
    descripcion,
    monto,
    categoria,
    fechaOperacion,
    motivo
}) => {

    administradorId = normalizarId(administradorId);
    usuarioId = normalizarId(usuarioId);

    const uuid = validarClaveIdempotencia(
        idempotencyKey
    );

    const motivoNormalizado =
        normalizarMotivo(motivo);

    const datos = normalizarDatosGasto({
        rutaId,
        descripcion,
        monto,
        categoria,
        fechaOperacion
    });

    return ejecutarTransaccion(async client => {

        // Bloquear usuarios en orden ascendente
        // para evitar inversiones de bloqueo.

        const ids = [
            ...new Set([
                administradorId,
                usuarioId
            ])
        ].sort((a, b) => a - b);

        const usuarios = new Map();

        for (const id of ids) {

            usuarios.set(
                id,
                await obtenerUsuarioParaActualizar(
                    id,
                    client
                )
            );

        }

        const administrador =
            usuarios.get(administradorId);

        validarUsuario(
            administrador,
            ['admin']
        );

        if (!usuarios.get(usuarioId)) {

            throw new ErrorNegocio(
                'Usuario propietario no encontrado',
                404,
                'USUARIO_NO_ENCONTRADO'
            );

        }


        let operacion = await obtenerOperacion(
            usuarioId,
            uuid,
            client
        );

        if (operacion) {

            validarCoincidencia(
                operacion,
                datos
            );

            if (operacion.estado === 'registrada') {

                throw new ErrorNegocio(
                    'Una operación registrada no puede descartarse',
                    409,
                    'OPERACION_REGISTRADA'
                );

            }

            if (operacion.estado === 'descartada') {

                return {
                    estado: 'descartada',
                    operacion
                };

            }

        }


        const ruta =
            await obtenerRutaParaActualizar(
                datos.rutaId,
                client
            );

        validarRuta(
            ruta,
            administrador
        );


        if (!operacion) {

            // Crear una marca persistente para
            // impedir un registro posterior
            // con este mismo UUID.

            operacion = await crearOperacion({
                usuarioId,
                idempotencyKey: uuid,
                ...datos
            }, client);

        }


        const descartada = await marcarDescartada({
            operacionId: operacion.id,
            administradorId,
            motivo: motivoNormalizado
        }, client);

        if (!descartada) {
            throw new Error(
                'No fue posible descartar la operación'
            );
        }

        return {
            estado: 'descartada',
            operacion: descartada
        };

    });
};


// ========================================
// ANULACIÓN ADMINISTRATIVA
// ========================================

const anularGastoService = async ({
    administradorId,
    gastoId,
    motivo
}) => {

    administradorId = normalizarId(administradorId);
    gastoId = normalizarId(gastoId);

    const motivoNormalizado =
        normalizarMotivo(motivo);

    return ejecutarTransaccion(async client => {

        // 1. Bloquear administrador.

        const administrador =
            await obtenerUsuarioParaActualizar(
                administradorId,
                client
            );

        validarUsuario(
            administrador,
            ['admin']
        );


        // 2. Identificar la ruta del gasto.

        const referencia = await obtenerGastoPorId(
            gastoId,
            client
        );

        if (!referencia) {

            throw new ErrorNegocio(
                'Gasto no encontrado',
                404,
                'GASTO_NO_ENCONTRADO'
            );

        }


        // 3. Bloquear ruta antes del gasto.

        const ruta =
            await obtenerRutaParaActualizar(
                referencia.ruta_id,
                client
            );

        validarRuta(
            ruta,
            administrador
        );

        if (!ruta.activa) {

            throw new ErrorNegocio(
                'No se pueden modificar gastos de una ruta inactiva',
                409,
                'RUTA_INACTIVA'
            );

        }


        // 4. Bloquear gasto y revalidar.

        const gasto = await bloquearGasto(
            gastoId,
            client
        );

        if (
            !gasto ||
            gasto.ruta_id !== ruta.id
        ) {

            throw new ErrorNegocio(
                'El contexto del gasto cambió',
                409,
                'CONTEXTO_MODIFICADO'
            );

        }


        if (gasto.estado !== 'vigente') {

            throw new ErrorNegocio(
                'El gasto ya fue anulado',
                409,
                'GASTO_YA_ANULADO'
            );

        }


        // 5. Proteger todos los cierres afectados.

        if (
            await existenCierresDesdeFecha(
                ruta.id,
                gasto.fecha,
                client
            )
        ) {

            throw new ErrorNegocio(
                'Existen cierres vigentes que impiden anular este gasto',
                409,
                'CIERRES_VIGENTES'
            );

        }


        // 6. Anular sin crear movimientos de caja.

        const anulado = await anularGasto({
            gastoId,
            administradorId,
            motivo: motivoNormalizado
        }, client);

        if (!anulado) {
            throw new Error(
                'No fue posible anular el gasto'
            );
        }

        return anulado;

    });
};


module.exports = {
    registrarGasto,
    verificarOperacionGasto,
    descartarOperacionGasto,
    anularGastoService
};
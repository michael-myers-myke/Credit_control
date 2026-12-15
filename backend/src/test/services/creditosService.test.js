const { test, mock } = require('node:test');

const assert = require('node:assert/strict');

const {
    crearMocksAnulacion
} = require('../helpers/creditosMocks');

const {
    crearCreditosService
} = require('../../services/creditosService');

const {
    ErrorNegocio
} = require('../../utils/errores');


const verificarAislamiento = () => {

    const modulosReales = [
        '../../db/pool',
        '../../services/creditosDependencies',
        '../../models/userModel',
        '../../models/rutasModel',
        '../../models/creditosModel',
        '../../models/cierresModel',
        '../../models/cajaModel'
    ];

    for (const modulo of modulosReales) {

        const rutaModulo = require.resolve(modulo);

        assert.equal(
            Boolean(require.cache[rutaModulo]),
            false,
            `Se cargó una dependencia real: ${modulo}`
        );

    }

};



const verificarRechazoAntesDeConsultarCredito = (mocks) => {

    // 1. Verificar conexión al pool
    assert.equal(
        mocks.pool.connect.mock.callCount(),
        1
    );

    // 2. Verificar consulta del usuario
    assert.equal(
        mocks.userModel
            .obtenerUsuarioParaActualizar
            .mock.callCount(),
        1
    );

    assert.deepEqual(
        mocks.userModel
            .obtenerUsuarioParaActualizar
            .mock.calls[0].arguments,
        [mocks.usuario.id, mocks.client]
    );

    // 3. Verificar que no se consultó el crédito
    assert.equal(
        mocks.creditosModel
            .obtenerRutaDeCredito
            .mock.callCount(),
        0
    );

    // 4. Verificar que no se consultó la ruta
    assert.equal(
        mocks.rutasModel
            .obtenerRutaParaActualizar
            .mock.callCount(),
        0
    );

    // 5. Verificar que no se bloqueó el crédito
    assert.equal(
        mocks.creditosModel
            .obtenerCreditoParaActualizar
            .mock.callCount(),
        0
    );

    // 6. Verificar que no se consultaron pagos
    assert.equal(
        mocks.creditosModel
            .tienePagosAsociados
            .mock.callCount(),
        0
    );

    // 7. Verificar que no se consultaron devoluciones
    assert.equal(
        mocks.cajaModel
            .obtenerDevolucionPorCredito
            .mock.callCount(),
        0
    );

    // 8. Verificar que no se consultaron cierres
    assert.equal(
        mocks.cierresModel
            .existenCierresDesdeFecha
            .mock.callCount(),
        0
    );

    // 9. Verificar que no se consultó la fecha
    assert.equal(
        mocks.fechas.hoyColombia.mock.callCount(),
        0
    );

    // 10. Verificar ausencia de escrituras financieras
    assert.equal(
        mocks.creditosModel
            .anularCredito
            .mock.callCount(),
        0
    );

    assert.equal(
        mocks.cajaModel
            .registrarDevolucionCredito
            .mock.callCount(),
        0
    );

    // 11. Verificar instrucciones transaccionales
    const consultas = mocks.client.query.mock.calls.map(
        llamada => llamada.arguments[0]
    );

    assert.deepEqual(
        consultas,
        ['BEGIN', 'ROLLBACK']
    );

    // 12. Verificar liberación de conexión
    assert.equal(
        mocks.client.release.mock.callCount(),
        1
    );

    // 13. Verificar aislamiento
    verificarAislamiento();

};


test('El entorno de pruebas funciona correctamente', () => {

    const ruta = {
        id: 4,
        activa: false
    };

    assert.equal(ruta.activa, false);

});


test('Simular la consulta de una ruta inactiva', async () => {

    const obtenerRuta = mock.fn(async () => ({
        id: 4,
        activa: false,
        cobrador_id: 9
    }));

    const ruta = await obtenerRuta(4);

    assert.equal(ruta.id, 4);
    assert.equal(ruta.activa, false);

    assert.equal(obtenerRuta.mock.callCount(), 1);

    assert.deepEqual(
        obtenerRuta.mock.calls[0].arguments,
        [4]
    );

});


test('Simular una transacción con rollback', async () => {

    const client = {
        query: mock.fn(async () => ({
            rows: []
        })),

        release: mock.fn()
    };

    await client.query('BEGIN');

    await client.query('ROLLBACK');

    client.release();

    assert.equal(client.query.mock.callCount(), 2);

    assert.deepEqual(
        client.query.mock.calls[0].arguments,
        ['BEGIN']
    );

    assert.deepEqual(
        client.query.mock.calls[1].arguments,
        ['ROLLBACK']
    );

    assert.equal(client.release.mock.callCount(), 1);

});



test(
    'Rechazar error_registro cuando la ruta está inactiva',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();


        // 2. Preparar dependencias simuladas
        const mocks = crearMocksAnulacion();


        // 3. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);


        // 4. Verificar condiciones iniciales
        assert.equal(mocks.ruta.activa, false);
        assert.equal(mocks.credito.estado, 'activo');
        assert.equal(mocks.usuario.rol, 'admin');


        // 5. Ejecutar el servicio y validar el rechazo
        await assert.rejects(

            () => anularCreditoService({

                creditoId: mocks.credito.id,
                usuarioId: mocks.usuario.id,

                motivo:
                    'El crédito fue registrado por equivocación',

                tipoCancelacion: 'error_registro'

            }),

            (error) => {

                assert.ok(error instanceof ErrorNegocio);

                assert.equal(error.status, 409);

                assert.equal(
                    error.message,
                    'No puedes anular créditos de una ruta inactiva'
                );

                return true;

            }

        );


        // 6. Verificar conexión simulada
        assert.equal(
            mocks.pool.connect.mock.callCount(),
            1
        );


        // 7. Verificar validación del administrador
        assert.equal(
            mocks.userModel
                .obtenerUsuarioParaActualizar
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.userModel
                .obtenerUsuarioParaActualizar
                .mock.calls[0].arguments,
            [mocks.usuario.id, mocks.client]
        );


        // 8. Verificar consulta del contexto del crédito
        assert.equal(
            mocks.creditosModel
                .obtenerRutaDeCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.creditosModel
                .obtenerRutaDeCredito
                .mock.calls[0].arguments,
            [mocks.credito.id, mocks.client]
        );


        // 9. Verificar consulta de la ruta
        assert.equal(
            mocks.rutasModel
                .obtenerRutaParaActualizar
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.rutasModel
                .obtenerRutaParaActualizar
                .mock.calls[0].arguments,
            [mocks.ruta.id, mocks.client]
        );


        // 10. Verificar que el flujo financiero se detuvo
        assert.equal(
            mocks.creditosModel
                .obtenerCreditoParaActualizar
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.creditosModel
                .tienePagosAsociados
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.cajaModel
                .obtenerDevolucionPorCredito
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.fechas
                .hoyColombia
                .mock.callCount(),
            0
        );


        // 11. Verificar que no hubo escrituras financieras
        assert.equal(
            mocks.creditosModel
                .anularCredito
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.callCount(),
            0
        );


        // 12. Verificar las instrucciones de transacción
        const consultas = mocks.client.query.mock.calls.map(
            llamada => llamada.arguments[0]
        );

        assert.deepEqual(
            consultas,
            ['BEGIN', 'ROLLBACK']
        );


        // 13. Verificar liberación de conexión
        assert.equal(
            mocks.client.release.mock.callCount(),
            1
        );


        // 14. Verificar aislamiento después de la ejecución
        verificarAislamiento();

    }
);



test(
    'Rechazar devolucion_completa cuando la ruta está inactiva',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();


        // 2. Preparar dependencias simuladas
        const mocks = crearMocksAnulacion();


        // 3. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);


        // 4. Verificar condiciones iniciales
        assert.equal(mocks.ruta.activa, false);
        assert.equal(mocks.credito.estado, 'activo');
        assert.equal(mocks.usuario.rol, 'admin');


        // 5. Ejecutar servicio y comprobar rechazo
        await assert.rejects(

            () => anularCreditoService({

                creditoId: mocks.credito.id,
                usuarioId: mocks.usuario.id,

                motivo:
                    'El cliente devolvió la totalidad del dinero desembolsado',

                tipoCancelacion: 'devolucion_completa'

            }),

            (error) => {

                assert.ok(error instanceof ErrorNegocio);

                assert.equal(error.status, 409);

                assert.equal(
                    error.message,
                    'No puedes anular créditos de una ruta inactiva'
                );

                return true;

            }

        );


        // 6. Verificar conexión simulada
        assert.equal(
            mocks.pool.connect.mock.callCount(),
            1
        );


        // 7. Verificar validación del administrador
        assert.equal(
            mocks.userModel
                .obtenerUsuarioParaActualizar
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.userModel
                .obtenerUsuarioParaActualizar
                .mock.calls[0].arguments,
            [mocks.usuario.id, mocks.client]
        );


        // 8. Verificar contexto del crédito
        assert.equal(
            mocks.creditosModel
                .obtenerRutaDeCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.creditosModel
                .obtenerRutaDeCredito
                .mock.calls[0].arguments,
            [mocks.credito.id, mocks.client]
        );


        // 9. Verificar consulta de la ruta
        assert.equal(
            mocks.rutasModel
                .obtenerRutaParaActualizar
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.rutasModel
                .obtenerRutaParaActualizar
                .mock.calls[0].arguments,
            [mocks.ruta.id, mocks.client]
        );


        // 10. Verificar interrupción del flujo financiero
        assert.equal(
            mocks.creditosModel
                .obtenerCreditoParaActualizar
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.creditosModel
                .tienePagosAsociados
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.cajaModel
                .obtenerDevolucionPorCredito
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.callCount(),
            0
        );

        assert.equal(
            mocks.fechas
                .hoyColombia
                .mock.callCount(),
            0
        );


        // 11. Verificar que no se actualizó el crédito
        assert.equal(
            mocks.creditosModel
                .anularCredito
                .mock.callCount(),
            0
        );


        // 12. Verificar que no se registró la devolución
        assert.equal(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.callCount(),
            0
        );


        // 13. Verificar instrucciones de transacción
        const consultas = mocks.client.query.mock.calls.map(
            llamada => llamada.arguments[0]
        );

        assert.deepEqual(
            consultas,
            ['BEGIN', 'ROLLBACK']
        );


        // 14. Verificar liberación de conexión
        assert.equal(
            mocks.client.release.mock.callCount(),
            1
        );


        // 15. Verificar aislamiento final
        verificarAislamiento();

    }
);



test(
    'Ejecutar rollback si falla el registro de una devolución',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();


        // 2. Crear dependencias simuladas
        const mocks = crearMocksAnulacion();


        // 3. Simular una ruta activa
        mocks.ruta.activa = true;


        // 4. Simular actualización exitosa del crédito
        const creditoActualizado = {
            ...mocks.credito,
            estado: 'cancelado',
            tipo_cancelacion: 'devolucion_completa'
        };

        mocks.creditosModel.anularCredito.mock
            .mockImplementation(async () => {
                return creditoActualizado;
            });


        // 5. Simular un error al registrar la devolución
        const errorSimulado = new Error(
            'Error simulado al registrar la devolución'
        );

        mocks.cajaModel.registrarDevolucionCredito.mock
            .mockImplementation(async () => {
                throw errorSimulado;
            });


        // 6. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);


        // 7. Verificar condiciones iniciales
        assert.equal(mocks.ruta.activa, true);
        assert.equal(mocks.credito.estado, 'activo');
        assert.equal(mocks.usuario.rol, 'admin');


        // 8. Preparar datos de anulación
        const datosAnulacion = {
            creditoId: mocks.credito.id,
            usuarioId: mocks.usuario.id,
            motivo:
                'El cliente devolvió la totalidad del dinero desembolsado',
            tipoCancelacion: 'devolucion_completa'
        };


        // 9. Ejecutar el servicio y comprobar el error
        await assert.rejects(

            () => anularCreditoService(datosAnulacion),

            (error) => {

                assert.strictEqual(
                    error,
                    errorSimulado
                );

                return true;

            }

        );


        // 10. Verificar conexión simulada
        assert.equal(
            mocks.pool.connect.mock.callCount(),
            1
        );


        // 11. Verificar actualización del crédito
        assert.equal(
            mocks.creditosModel
                .anularCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.creditosModel
                .anularCredito
                .mock.calls[0].arguments,
            [
                {
                    creditoId: mocks.credito.id,
                    usuarioId: mocks.usuario.id,
                    motivo: datosAnulacion.motivo,
                    tipoCancelacion: 'devolucion_completa'
                },
                mocks.client
            ]
        );


        // 12. Verificar intento de registrar devolución
        assert.equal(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.calls[0].arguments,
            [
                {
                    creditoId: mocks.credito.id,
                    rutaId: mocks.ruta.id,
                    monto: mocks.credito.monto,
                    usuarioId: mocks.usuario.id,
                    fecha: '2026-12-14',
                    descripcion:
                        `Devolución completa del crédito #${mocks.credito.id}`
                },
                mocks.client
            ]
        );


        // 13. Verificar instrucciones de transacción
        const consultas = mocks.client.query.mock.calls.map(
            llamada => llamada.arguments[0]
        );

        assert.deepEqual(
            consultas,
            ['BEGIN', 'ROLLBACK']
        );


        // 14. Verificar liberación de conexión
        assert.equal(
            mocks.client.release.mock.callCount(),
            1
        );


        // 15. Verificar aislamiento final
        verificarAislamiento();

    }
);


test(
    'Rechazar error_registro solicitado por un cobrador',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();

        // 2. Crear dependencias simuladas
        const mocks = crearMocksAnulacion();

        // 3. Configurar usuario y ruta
        mocks.usuario.rol = 'cobrador';
        mocks.usuario.activo = true;

        mocks.ruta.activa = true;
        mocks.ruta.cobrador_id = mocks.usuario.id;

        // 4. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);

        // 5. Verificar condiciones iniciales
        assert.equal(mocks.usuario.rol, 'cobrador');
        assert.equal(mocks.usuario.activo, true);
        assert.equal(mocks.ruta.activa, true);
        assert.equal(mocks.credito.estado, 'activo');

        // 6. Ejecutar servicio y comprobar rechazo
        await assert.rejects(

            () => anularCreditoService({

                creditoId: mocks.credito.id,
                usuarioId: mocks.usuario.id,

                motivo:
                    'El crédito fue registrado por equivocación',

                tipoCancelacion: 'error_registro'

            }),

            (error) => {

                assert.ok(error instanceof ErrorNegocio);

                assert.equal(error.status, 403);

                assert.equal(
                    error.message,
                    'Solo un administrador puede anular créditos'
                );

                return true;

            }

        );

        // 7. Verificar interrupción del flujo
        verificarRechazoAntesDeConsultarCredito(mocks);

    }
);


test(
    'Rechazar devolucion_completa solicitada por un cobrador',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();

        // 2. Crear dependencias simuladas
        const mocks = crearMocksAnulacion();

        // 3. Configurar usuario y ruta
        mocks.usuario.rol = 'cobrador';
        mocks.usuario.activo = true;

        mocks.ruta.activa = true;
        mocks.ruta.cobrador_id = mocks.usuario.id;

        // 4. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);

        // 5. Verificar condiciones iniciales
        assert.equal(mocks.usuario.rol, 'cobrador');
        assert.equal(mocks.usuario.activo, true);
        assert.equal(mocks.ruta.activa, true);
        assert.equal(mocks.credito.estado, 'activo');

        // 6. Ejecutar servicio y comprobar rechazo
        await assert.rejects(

            () => anularCreditoService({

                creditoId: mocks.credito.id,
                usuarioId: mocks.usuario.id,

                motivo:
                    'El cliente devolvió la totalidad del dinero desembolsado',

                tipoCancelacion: 'devolucion_completa'

            }),

            (error) => {

                assert.ok(error instanceof ErrorNegocio);

                assert.equal(error.status, 403);

                assert.equal(
                    error.message,
                    'Solo un administrador puede anular créditos'
                );

                return true;

            }

        );

        // 7. Verificar interrupción del flujo
        verificarRechazoAntesDeConsultarCredito(mocks);

    }
);


test(
    'Permitir error_registro solicitado por un administrador activo',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();

        // 2. Preparar mocks
        const mocks = crearMocksAnulacion();

        // 3. Simular una ruta activa
        mocks.ruta.activa = true;

        // 4. Preparar datos de anulación
        const datosAnulacion = {
            creditoId: mocks.credito.id,
            usuarioId: mocks.usuario.id,
            motivo:
                'El crédito fue registrado por equivocación',
            tipoCancelacion: 'error_registro'
        };

        // 5. Simular crédito actualizado
        const creditoActualizado = {
            ...mocks.credito,
            estado: 'cancelado',
            tipo_cancelacion: 'error_registro',
            cancelado_por: mocks.usuario.id,
            motivo_cancelacion: datosAnulacion.motivo
        };

        mocks.creditosModel.anularCredito.mock
            .mockImplementation(async () => {
                return creditoActualizado;
            });

        // 6. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);

        // 7. Verificar condiciones iniciales
        assert.equal(mocks.usuario.rol, 'admin');
        assert.equal(mocks.usuario.activo, true);
        assert.equal(mocks.ruta.activa, true);
        assert.equal(mocks.credito.estado, 'activo');

        // 8. Ejecutar servicio
        const resultado = await anularCreditoService(
            datosAnulacion
        );

        // 9. Verificar resultado
        assert.deepEqual(resultado, {
            credito: creditoActualizado,
            devolucion: null
        });

        assert.equal(
            resultado.credito.estado,
            'cancelado'
        );

        // 10. Verificar consulta de cierres
        assert.equal(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.calls[0].arguments,
            [
                mocks.ruta.id,
                mocks.credito.fecha_desembolso,
                mocks.client
            ]
        );

        // 11. Verificar actualización del crédito
        assert.equal(
            mocks.creditosModel
                .anularCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.creditosModel
                .anularCredito
                .mock.calls[0].arguments,
            [
                datosAnulacion,
                mocks.client
            ]
        );

        // 12. Verificar ausencia de devolución
        assert.equal(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.callCount(),
            0
        );

        // 13. Verificar transacción exitosa
        verificarTransaccionExitosa(mocks);

    }
);



test(
    'Permitir devolucion_completa solicitada por un administrador activo',
    async () => {

        // 1. Verificar aislamiento inicial
        verificarAislamiento();

        // 2. Preparar mocks
        const mocks = crearMocksAnulacion();

        // 3. Simular una ruta activa
        mocks.ruta.activa = true;

        // Simular desembolso en una fecha anterior
        mocks.credito.fecha_desembolso = '2026-12-13';

        // 4. Preparar datos de anulación
        const datosAnulacion = {
            creditoId: mocks.credito.id,
            usuarioId: mocks.usuario.id,
            motivo:
                'El cliente devolvió la totalidad del dinero desembolsado',
            tipoCancelacion: 'devolucion_completa'
        };

        // 5. Simular actualización del crédito
        const creditoActualizado = {
            ...mocks.credito,
            estado: 'cancelado',
            tipo_cancelacion: 'devolucion_completa',
            cancelado_por: mocks.usuario.id,
            motivo_cancelacion: datosAnulacion.motivo
        };

        mocks.creditosModel.anularCredito.mock
            .mockImplementation(async () => {
                return creditoActualizado;
            });

        // 6. Simular movimiento de devolución
        const devolucionRegistrada = {
            id: 1000,
            credito_id: mocks.credito.id,
            ruta_id: mocks.ruta.id,
            tipo: 'devolucion',
            monto: mocks.credito.monto,
            usuario_id: mocks.usuario.id,
            fecha: '2026-12-14'
        };

        mocks.cajaModel.registrarDevolucionCredito.mock
            .mockImplementation(async () => {
                return devolucionRegistrada;
            });

        // 7. Crear instancia del servicio
        const {
            anularCreditoService
        } = crearCreditosService(mocks.dependencias);

        // 8. Verificar condiciones iniciales
        assert.equal(mocks.usuario.rol, 'admin');
        assert.equal(mocks.usuario.activo, true);
        assert.equal(mocks.ruta.activa, true);
        assert.equal(mocks.credito.estado, 'activo');

        // 9. Ejecutar servicio
        const resultado = await anularCreditoService(
            datosAnulacion
        );

        // 10. Verificar resultado completo
        assert.deepEqual(resultado, {
            credito: creditoActualizado,
            devolucion: devolucionRegistrada
        });

        // 11. Verificar actualización del crédito
        assert.equal(
            mocks.creditosModel
                .anularCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.creditosModel
                .anularCredito
                .mock.calls[0].arguments,
            [
                datosAnulacion,
                mocks.client
            ]
        );

        // 12. Verificar registro de devolución
        assert.equal(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.cajaModel
                .registrarDevolucionCredito
                .mock.calls[0].arguments,
            [
                {
                    creditoId: mocks.credito.id,
                    rutaId: mocks.ruta.id,
                    monto: mocks.credito.monto,
                    usuarioId: mocks.usuario.id,
                    fecha: '2026-12-14',
                    descripcion:
                        `Devolución completa del crédito #${mocks.credito.id}`
                },
                mocks.client
            ]
        );

        // 13. Verificar consulta de cierres
        assert.equal(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.callCount(),
            1
        );

        assert.deepEqual(
            mocks.cierresModel
                .existenCierresDesdeFecha
                .mock.calls[0].arguments,
            [
                mocks.ruta.id,
                '2026-12-14',
                mocks.client
            ]
        );

        // 14. Verificar orden de las escrituras
        const llamadaAnulacion = mocks.creditosModel
            .anularCredito.mock.calls[0];

        const llamadaDevolucion = mocks.cajaModel
            .registrarDevolucionCredito.mock.calls[0];

        assert.strictEqual(
            llamadaAnulacion.arguments[1],
            llamadaDevolucion.arguments[1]
        );

        // 15. Verificar transacción exitosa
        verificarTransaccionExitosa(mocks);

    }
);





const escenariosUsuariosNoAutorizados = [
    {
        nombre: 'administrador inactivo',
        rol: 'admin',
        activo: false,
        existe: true
    },
    {
        nombre: 'cobrador inactivo',
        rol: 'cobrador',
        activo: false,
        existe: true
    },
    {
        nombre: 'usuario inexistente',
        rol: null,
        activo: false,
        existe: false
    }
];

const modalidadesAnulacion = [
    {
        tipo: 'error_registro',
        motivo:
            'El crédito fue registrado por equivocación'
    },
    {
        tipo: 'devolucion_completa',
        motivo:
            'El cliente devolvió la totalidad del dinero desembolsado'
    }
];



for (const escenario of escenariosUsuariosNoAutorizados) {

    for (const modalidad of modalidadesAnulacion) {

        test(
            `Rechazar ${modalidad.tipo} solicitado por ${escenario.nombre}`,
            async () => {

                // 1. Verificar aislamiento inicial
                verificarAislamiento();

                // 2. Crear dependencias simuladas
                const mocks = crearMocksAnulacion();

                // 3. Configurar el escenario del usuario
                mocks.usuario.rol = escenario.rol;
                mocks.usuario.activo = escenario.activo;

                // 4. Simular una ruta activa
                mocks.ruta.activa = true;
                mocks.ruta.cobrador_id = mocks.usuario.id;

                // 5. Simular usuario inexistente
                if (!escenario.existe) {

                    mocks.userModel
                        .obtenerUsuarioParaActualizar
                        .mock.mockImplementation(async () => {
                            return undefined;
                        });

                }

                // 6. Crear instancia del servicio
                const {
                    anularCreditoService
                } = crearCreditosService(
                    mocks.dependencias
                );

                // 7. Verificar condiciones iniciales
                assert.equal(mocks.ruta.activa, true);

                assert.equal(
                    mocks.credito.estado,
                    'activo'
                );

                assert.equal(
                    mocks.usuario.activo,
                    false
                );

                // 8. Ejecutar el servicio
                await assert.rejects(

                    () => anularCreditoService({

                        creditoId: mocks.credito.id,
                        usuarioId: mocks.usuario.id,
                        motivo: modalidad.motivo,
                        tipoCancelacion: modalidad.tipo

                    }),

                    (error) => {

                        assert.ok(
                            error instanceof ErrorNegocio
                        );

                        assert.equal(
                            error.status,
                            401
                        );

                        assert.equal(
                            error.message,
                            'Usuario no autorizado'
                        );

                        return true;

                    }

                );

                // 9. Verificar interrupción del flujo
                verificarRechazoAntesDeConsultarCredito(
                    mocks
                );

            }
        );

    }

}



const verificarTransaccionExitosa = (mocks) => {

    // Verificar conexión al pool
    assert.equal(
        mocks.pool.connect.mock.callCount(),
        1
    );

    // Obtener instrucciones transaccionales
    const consultas = mocks.client.query.mock.calls.map(
        llamada => llamada.arguments[0]
    );

    // Verificar BEGIN y COMMIT sin ROLLBACK
    assert.deepEqual(
        consultas,
        ['BEGIN', 'COMMIT']
    );

    // Verificar liberación de conexión
    assert.equal(
        mocks.client.release.mock.callCount(),
        1
    );

    // Verificar aislamiento
    verificarAislamiento();

};


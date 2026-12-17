const {

    test,

    before,

    after

} = require('node:test');

const assert = require('node:assert/strict');


const {

    iniciarEntorno,

    cerrarEntorno,

    crearEscenario,

    crearDatosPago,

    solicitar,

    registrarPago,

    verificarOperacion,

    descartarOperacion,

    consultarEstadoCuota,

    consultarOperacion,

    prepararOperacionPendiente,

    desactivarRuta,

    randomUUID

} = require('../helpers/pagosTestHelpers');


before(iniciarEntorno);

after(cerrarEntorno);


// ========================================
// C.1 — IDEMPOTENCIA
// ========================================

test('Repetir el mismo UUID no duplica el pago', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const primera = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(
        primera.status,
        201,
        JSON.stringify(primera.body)
    );


    const segunda = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(
        segunda.status,
        200,
        JSON.stringify(segunda.body)
    );


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 1);

    assert.equal(estado.total_pagado, '30000.00');

    assert.equal(estado.saldo_pendiente, '70000.00');


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'registrada');

    assert.ok(operacion.pago_id);

});


// ========================================
// C.2 — RECUPERACIÓN
// ========================================

test('Recupera un pago confirmado cuya respuesta no se utilizó', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const registro = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(registro.status, 201);


    // Simular que la interfaz no utilizó
    // el contenido de la respuesta original.

    const recuperacion = await verificarOperacion(

        escenario.cobrador,

        uuid

    );

    assert.equal(recuperacion.status, 200);

    assert.equal(

        recuperacion.body.estado,

        'registrada'

    );


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 1);

    assert.equal(estado.saldo_pendiente, '70000.00');

});


// ========================================
// C.3 — UUID INCOMPATIBLE
// ========================================

test('Rechaza reutilizar un UUID con otro monto', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const registro = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(registro.status, 201);


    const incompatible = await registrarPago(

        escenario.cobrador,

        {

            ...datos,

            monto: '20000.00'

        },

        uuid

    );

    assert.equal(incompatible.status, 409);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 1);

    assert.equal(estado.total_pagado, '30000.00');

});


// ========================================
// C.4 — OPERACIÓN DESCONOCIDA
// ========================================

test('Un UUID desconocido no confirma un pago', async () => {

    const escenario = await crearEscenario();

    const resultado = await verificarOperacion(

        escenario.cobrador,

        randomUUID()

    );

    assert.equal(resultado.status, 200);

    assert.equal(

        resultado.body.estado,

        'no_verificable'

    );

});


// ========================================
// E.1 — LISTADO ADMINISTRATIVO
// ========================================

test('El administrador puede consultar operaciones pendientes', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    const resultado = await solicitar(

        '/pagos/operaciones/revision',

        {

            usuario: escenario.administrador

        }

    );

    assert.equal(resultado.status, 200);

    assert.ok(Array.isArray(resultado.body));

    assert.ok(

        resultado.body.some(

            operacion =>

                operacion.idempotency_key === uuid &&

                operacion.estado === 'pendiente'

        )

    );

});


// ========================================
// E.2 — DESCARTAR PENDIENTE
// ========================================

test('El administrador descarta una operación pendiente', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    const resultado = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(
        resultado.status,
        200,
        JSON.stringify(resultado.body)
    );

    assert.equal(resultado.body.estado, 'descartada');


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'descartada');

    assert.equal(

        operacion.resuelto_por,

        escenario.administrador.id

    );

    assert.ok(operacion.resuelto_en);

    assert.equal(operacion.pago_id, null);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

    assert.equal(estado.saldo_pendiente, '100000.00');

});


// ========================================
// E.3 — DESCARTAR RECHAZADA
// ========================================

test('El administrador puede descartar una operación rechazada', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    // Preparar artificialmente una ruta inactiva
    // para evaluar la defensa del módulo de pagos.

    await desactivarRuta(escenario.rutaId);


    const registro = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.ok(registro.status >= 400);

    assert.ok(registro.status < 500);


    const rechazada = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.ok(rechazada);

    assert.equal(rechazada.estado, 'rechazada');


    const descarte = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(descarte.status, 200);


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'descartada');

    assert.equal(operacion.pago_id, null);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

});


// ========================================
// E.4 — OPERACIÓN HISTÓRICA
// ========================================

test('Permite descartar una operación histórica sin saldo esperado', async () => {

    const escenario = await crearEscenario();

    const uuid = randomUUID();

    const datos = crearDatosPago(escenario);

    delete datos.saldo_esperado;


    const resultado = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(
        resultado.status,
        200,
        JSON.stringify(resultado.body)
    );


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'descartada');

    assert.equal(operacion.saldo_esperado, null);

    assert.equal(operacion.pago_id, null);

});


// ========================================
// E.5 — PROTEGER PAGOS REGISTRADOS
// ========================================

test('No permite descartar una operación registrada', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const registro = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(registro.status, 201);


    const descarte = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(descarte.status, 409);


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'registrada');

    assert.ok(operacion.pago_id);

});


// ========================================
// E.6 — AUDITORÍA DEL MOTIVO
// ========================================

test('Rechaza motivos de descarte demasiado cortos', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    const resultado = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos,

        'Corto'

    );

    assert.equal(resultado.status, 400);


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'pendiente');

    assert.equal(operacion.resuelto_por, null);

});


// ========================================
// E.7 — VERIFICACIÓN DEL PROPIETARIO
// ========================================

test('El propietario puede verificar su operación descartada', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    const descarte = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(descarte.status, 200);


    const resultado = await verificarOperacion(

        escenario.cobrador,

        uuid

    );

    assert.equal(resultado.status, 200);

    assert.equal(resultado.body.estado, 'descartada');

});


// ========================================
// E.8 — PROTEGER OPERACIONES DESCARTADAS
// ========================================

test('Una operación descartada no puede registrar posteriormente un pago', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    const descarte = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuid,

        datos

    );

    assert.equal(descarte.status, 200);


    const registro = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(registro.status, 409);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

});


// ========================================
// F — PERMISOS DEL BACKEND
// ========================================

test('El cobrador no puede consultar el panel administrativo', async () => {

    const escenario = await crearEscenario();


    const resultado = await solicitar(

        '/pagos/operaciones/revision',

        {

            usuario: escenario.cobrador

        }

    );

    assert.equal(resultado.status, 403);

});


test('El asesor no puede registrar pagos', async () => {

    const escenario = await crearEscenario();


    const resultado = await registrarPago(

        escenario.asesor,

        crearDatosPago(escenario),

        randomUUID()

    );

    assert.equal(resultado.status, 403);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

});


test('Otro cobrador no puede registrar pagos en una ruta ajena', async () => {

    const escenario = await crearEscenario();

    const uuid = randomUUID();

    const resultado = await registrarPago(

        escenario.otroCobrador,

        crearDatosPago(escenario),

        uuid

    );

    // Verificar que no existan efectos financieros.
    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

    assert.equal(
        estado.saldo_pendiente,
        '100000.00'
    );

    // Verificar que no se haya creado una operación.
    const operacion = await consultarOperacion(

        escenario.otroCobrador.id,

        uuid

    );

    assert.equal(operacion, null);

    // Mostrar el motivo exacto del rechazo.
    console.log(
        'Respuesta de acceso a ruta ajena:',
        resultado
    );

    assert.equal(

        resultado.status,

        404,

        JSON.stringify(resultado.body)

    );

});;


test('Otro usuario no puede recuperar un pago ajeno mediante su UUID', async () => {

    const escenario = await crearEscenario();

    const uuid = randomUUID();


    const registro = await registrarPago(

        escenario.cobrador,

        crearDatosPago(escenario),

        uuid

    );

    assert.equal(registro.status, 201);


    const resultado = await verificarOperacion(

        escenario.otroCobrador,

        uuid

    );

    assert.equal(resultado.status, 200);

    assert.equal(

        resultado.body.estado,

        'no_verificable'

    );

});


test('Una solicitud sin autenticación no puede registrar pagos', async () => {

    const escenario = await crearEscenario();


    const resultado = await solicitar(

        '/pagos',

        {

            method: 'POST',

            datos: crearDatosPago(escenario),

            idempotencyKey: randomUUID()

        }

    );

    assert.equal(resultado.status, 401);


    const estado = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(estado.cantidad_pagos, 0);

});


test('Las variables QA deshabilitadas bloquean POST y PATCH', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();

    const valorOriginal = process.env.PAGOS_REGISTRO_QA;


    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuid

    );


    try {

        process.env.PAGOS_REGISTRO_QA = 'false';


        const registro = await registrarPago(

            escenario.cobrador,

            datos,

            uuid

        );

        assert.equal(registro.status, 403);


        const descarte = await descartarOperacion(

            escenario.administrador,

            escenario.cobrador,

            uuid,

            datos

        );

        assert.equal(descarte.status, 403);


        const operacion = await consultarOperacion(

            escenario.cobrador.id,

            uuid

        );

        assert.equal(operacion.estado, 'pendiente');


        const estado = await consultarEstadoCuota(

            escenario.cuotaId

        );

        assert.equal(estado.cantidad_pagos, 0);

    } finally {

        process.env.PAGOS_REGISTRO_QA = valorOriginal;

    }

});
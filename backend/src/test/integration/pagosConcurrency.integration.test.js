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

    registrarPago,

    descartarOperacion,

    consultarEstadoCuota,

    consultarOperacion,

    randomUUID

} = require('../helpers/pagosTestHelpers');


before(iniciarEntorno);

after(cerrarEntorno);


// ========================================
// D.1 — MISMO UUID SIMULTÁNEO
// ========================================

test('Dos solicitudes simultáneas con el mismo UUID generan un solo pago', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const respuestas = await Promise.all([

        registrarPago(

            escenario.cobrador,

            datos,

            uuid

        ),

        registrarPago(

            escenario.cobrador,

            datos,

            uuid

        )

    ]);


    const estados = respuestas

        .map(respuesta => respuesta.status)

        .sort((a, b) => a - b);


    assert.deepEqual(

        estados,

        [200, 201],

        JSON.stringify(respuestas)

    );


    const cuota = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(cuota.cantidad_pagos, 1);

    assert.equal(cuota.total_pagado, '30000.00');

    assert.equal(cuota.saldo_pendiente, '70000.00');


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(operacion.estado, 'registrada');

});


// ========================================
// D.2 — DIFERENTES UUID Y MISMO SALDO
// ========================================

test('Dos UUID simultáneos con el mismo saldo esperado no generan dos pagos', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuidA = randomUUID();

    const uuidB = randomUUID();


    // Utilizamos dos usuarios autorizados
    // para comprobar también el bloqueo
    // compartido de ruta, crédito y cuota.

    const respuestas = await Promise.all([

        registrarPago(

            escenario.cobrador,

            datos,

            uuidA

        ),

        registrarPago(

            escenario.administrador,

            datos,

            uuidB

        )

    ]);


    const estados = respuestas

        .map(respuesta => respuesta.status)

        .sort((a, b) => a - b);


    assert.deepEqual(

        estados,

        [201, 409],

        JSON.stringify(respuestas)

    );


    const operacionA = await consultarOperacion(

        escenario.cobrador.id,

        uuidA

    );

    const operacionB = await consultarOperacion(

        escenario.administrador.id,

        uuidB

    );


    assert.ok(operacionA);

    assert.ok(operacionB);


    const estadosOperacion = [

        operacionA.estado,

        operacionB.estado

    ].sort();


    assert.deepEqual(

        estadosOperacion,

        ['desactualizada', 'registrada']

    );


    const desactualizada =

        operacionA.estado === 'desactualizada'

            ? operacionA

            : operacionB;


    assert.equal(

        desactualizada.codigo_rechazo,

        'SALDO_DESACTUALIZADO'

    );

    assert.equal(desactualizada.pago_id, null);


    const cuota = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(cuota.cantidad_pagos, 1);

    assert.equal(cuota.saldo_pendiente, '70000.00');

});


// ========================================
// D.3 — FORMULARIO DESACTUALIZADO
// ========================================

test('Un formulario con saldo antiguo no puede registrar otro pago', async () => {

    const escenario = await crearEscenario();

    const datosOriginales = crearDatosPago(escenario);

    const uuidA = randomUUID();

    const uuidB = randomUUID();


    const primerPago = await registrarPago(

        escenario.cobrador,

        datosOriginales,

        uuidA

    );

    assert.equal(primerPago.status, 201);


    const segundoPago = await registrarPago(

        escenario.cobrador,

        datosOriginales,

        uuidB

    );

    assert.equal(segundoPago.status, 409);


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuidB

    );

    assert.equal(operacion.estado, 'desactualizada');

    assert.equal(

        operacion.codigo_rechazo,

        'SALDO_DESACTUALIZADO'

    );


    const cuota = await consultarEstadoCuota(

        escenario.cuotaId

    );

    assert.equal(cuota.cantidad_pagos, 1);

    assert.equal(cuota.saldo_pendiente, '70000.00');

});


// ========================================
// D.5 — REGISTRO CONTRA DESCARTE
// ========================================

test('Registro y descarte simultáneos producen una única resolución definitiva', async () => {

    const escenario = await crearEscenario();

    const datos = crearDatosPago(escenario);

    const uuid = randomUUID();


    const [registro, descarte] = await Promise.all([

        registrarPago(

            escenario.cobrador,

            datos,

            uuid

        ),

        descartarOperacion(

            escenario.administrador,

            escenario.cobrador,

            uuid,

            datos

        )

    ]);


    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.ok(operacion);


    const cuota = await consultarEstadoCuota(

        escenario.cuotaId

    );


    if (operacion.estado === 'registrada') {

        assert.equal(registro.status, 201);

        assert.equal(descarte.status, 409);

        assert.equal(cuota.cantidad_pagos, 1);

        assert.equal(cuota.saldo_pendiente, '70000.00');

        assert.ok(operacion.pago_id);

        assert.equal(operacion.resuelto_por, null);

    } else if (operacion.estado === 'descartada') {

        assert.equal(registro.status, 409);

        assert.equal(descarte.status, 200);

        assert.equal(cuota.cantidad_pagos, 0);

        assert.equal(cuota.saldo_pendiente, '100000.00');

        assert.equal(operacion.pago_id, null);

        assert.equal(

            operacion.resuelto_por,

            escenario.administrador.id

        );

    } else {

        assert.fail(

            `Estado final inesperado: ${operacion.estado}`

        );

    }

});



/* ========================================
   CONCURRENCIA ENTRE PAGOS Y CIERRES
======================================== */

const {
    crearEscenarioFinanciero,
    cerrarDiaQA,
    consultarCajaQA,
    consultarCierreQA,
    consultarPagosRutaQA
} = require('../helpers/pagosTestHelpers');


test('Un pago anterior al cierre queda incluido en la caja final', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const pago = await registrarPago(

        escenario.cobrador,

        crearDatosPago(escenario),

        randomUUID()

    );

    assert.equal(
        pago.status,
        201,
        JSON.stringify(pago.body)
    );

    const respuestaCierre = await cerrarDiaQA(

        escenario.administrador,

        escenario

    );

    assert.equal(
        respuestaCierre.status,
        201,
        JSON.stringify(respuestaCierre.body)
    );

    const cierre =
        await consultarCierreQA(escenario);

    assert.ok(cierre);

    assert.equal(
        Number(cierre.total_cobrado),
        30000
    );

    assert.equal(
        Number(cierre.total_prestado),
        100000
    );

    assert.equal(
        Number(cierre.total_gastos),
        0
    );

    assert.equal(
        Number(cierre.caja_final),
        130000
    );

    const pagos =
        await consultarPagosRutaQA(escenario);

    assert.equal(pagos.cantidad, 1);

    assert.equal(pagos.total, '30000.00');

});


test('Un cierre anterior al pago impide modificar la recaudación', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const respuestaCierre = await cerrarDiaQA(

        escenario.administrador,

        escenario

    );

    assert.equal(
        respuestaCierre.status,
        201,
        JSON.stringify(respuestaCierre.body)
    );

    const uuid = randomUUID();

    const pago = await registrarPago(

        escenario.cobrador,

        crearDatosPago(escenario),

        uuid

    );

    assert.ok(

        pago.status >= 400 &&
        pago.status < 500,

        JSON.stringify(pago)

    );

    assert.equal(
        pago.body.codigo,
        'DIA_CERRADO'
    );

    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.equal(
        operacion?.estado,
        'rechazada'
    );

    assert.equal(
        operacion.codigo_rechazo,
        'DIA_CERRADO'
    );

    assert.equal(
        operacion.pago_id,
        null
    );

    const pagos =
        await consultarPagosRutaQA(escenario);

    assert.equal(pagos.cantidad, 0);

    assert.equal(pagos.total, '0.00');

    const cierre =
        await consultarCierreQA(escenario);

    assert.ok(cierre);

    assert.equal(
        Number(cierre.total_cobrado),
        0
    );

    assert.equal(
        Number(cierre.caja_final),
        100000
    );

    const estado =
        await consultarEstadoCuota(
            escenario.cuotaId
        );

    assert.equal(
        estado.saldo_pendiente,
        '100000.00'
    );

});


test('Pago y cierre simultáneos conservan la integridad financiera', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const uuid = randomUUID();

    const [pago, respuestaCierre] =
        await Promise.all([

            registrarPago(

                escenario.cobrador,

                crearDatosPago(escenario),

                uuid

            ),

            cerrarDiaQA(

                escenario.administrador,

                escenario

            )

        ]);

    assert.equal(
        respuestaCierre.status,
        201,
        JSON.stringify(respuestaCierre.body)
    );

    const cierre =
        await consultarCierreQA(escenario);

    assert.ok(cierre);

    const pagos =
        await consultarPagosRutaQA(escenario);

    const caja =
        await consultarCajaQA(escenario);

    const estado =
        await consultarEstadoCuota(
            escenario.cuotaId
        );

    const operacion = await consultarOperacion(

        escenario.cobrador.id,

        uuid

    );

    assert.ok(operacion);

    if (pago.status === 201) {

        // El pago obtuvo primero el bloqueo.

        assert.equal(
            operacion.estado,
            'registrada'
        );

        assert.equal(pagos.cantidad, 1);

        assert.equal(pagos.total, '30000.00');

        assert.equal(
            Number(cierre.total_cobrado),
            30000
        );

        assert.equal(
            Number(cierre.caja_final),
            130000
        );

        assert.equal(
            estado.saldo_pendiente,
            '70000.00'
        );

    } else {

        // El cierre obtuvo primero el bloqueo.

        assert.ok(
            pago.status >= 400 &&
            pago.status < 500,
            JSON.stringify(pago)
        );

        assert.equal(
            pago.body.codigo,
            'DIA_CERRADO'
        );

        assert.equal(
            operacion.estado,
            'rechazada'
        );

        assert.equal(
            operacion.codigo_rechazo,
            'DIA_CERRADO'
        );

        assert.equal(
            operacion.pago_id,
            null
        );

        assert.equal(pagos.cantidad, 0);

        assert.equal(pagos.total, '0.00');

        assert.equal(
            Number(cierre.total_cobrado),
            0
        );

        assert.equal(
            Number(cierre.caja_final),
            100000
        );

        assert.equal(
            estado.saldo_pendiente,
            '100000.00'
        );

    }

    // Independientemente del orden,
    // caja, cierre y pagos deben coincidir.

    assert.equal(
        Number(caja.cobrado_dia),
        Number(pagos.total)
    );

    assert.equal(
        Number(cierre.total_cobrado),
        Number(pagos.total)
    );

    assert.equal(

        Number(cierre.caja_final),

        Number(caja.movimientos)
        + Number(caja.cobrado_acum)
        - Number(caja.prestado_acum)
        - Number(caja.gastos_acum)

    );

});

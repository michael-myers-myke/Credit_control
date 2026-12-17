
const {
    test,
    before,
    after
} = require('node:test');

const assert = require('node:assert/strict');

const {

    iniciarEntorno,
    cerrarEntorno,

    crearEscenarioFinanciero,
    crearDatosPago,

    registrarPago,
    descartarOperacion,

    prepararOperacionPendiente,
    consultarOperacion,
    consultarEstadoCuota,

    consultarCajaQA,
    consultarPagosRutaQA,
    consultarCierreQA,

    cerrarDiaQA,

    randomUUID

} = require('../helpers/pagosTestHelpers');


before(iniciarEntorno);

after(cerrarEntorno);


/* ========================================
   VERIFICACIÓN DE TOTALES
======================================== */

const verificarTotalesCaja = (

    caja,

    totalCobrado

) => {

    assert.equal(
        Number(caja.movimientos),
        200000
    );

    assert.equal(
        Number(caja.movimientos_dia),
        200000
    );

    assert.equal(
        Number(caja.cobrado_dia),
        totalCobrado
    );

    assert.equal(
        Number(caja.cobrado_acum),
        totalCobrado
    );

    assert.equal(
        Number(caja.prestado_dia),
        100000
    );

    assert.equal(
        Number(caja.prestado_acum),
        100000
    );

    assert.equal(
        Number(caja.gastos_dia),
        0
    );

    assert.equal(
        Number(caja.gastos_acum),
        0
    );

    const cajaFinal =

        Number(caja.movimientos)

        + Number(caja.cobrado_acum)

        - Number(caja.prestado_acum)

        - Number(caja.gastos_acum);

    assert.equal(
        cajaFinal,
        100000 + totalCobrado
    );

};


/* ========================================
   PRUEBA 1: IDEMPOTENCIA Y CAJA
======================================== */

test('Un pago idempotente se contabiliza una sola vez en caja', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const cajaInicial =
        await consultarCajaQA(escenario);

    verificarTotalesCaja(
        cajaInicial,
        0
    );

    const uuid = randomUUID();

    const datos =
        crearDatosPago(escenario);

    const primero = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(
        primero.status,
        201,
        JSON.stringify(primero.body)
    );

    const segundo = await registrarPago(

        escenario.cobrador,

        datos,

        uuid

    );

    assert.equal(
        segundo.status,
        200,
        JSON.stringify(segundo.body)
    );

    const pagos =
        await consultarPagosRutaQA(escenario);

    assert.equal(pagos.cantidad, 1);

    assert.equal(pagos.total, '30000.00');

    const caja =
        await consultarCajaQA(escenario);

    verificarTotalesCaja(
        caja,
        30000
    );

});


/* ========================================
   PRUEBA 2: OPERACIONES NO CONFIRMADAS
======================================== */

test('Las operaciones no confirmadas no incrementan la recaudación', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const datos =
        crearDatosPago(escenario);

    // Operación pendiente.

    const uuidPendiente = randomUUID();

    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuidPendiente

    );

    const pendiente = await consultarOperacion(

        escenario.cobrador.id,

        uuidPendiente

    );

    assert.equal(
        pendiente?.estado,
        'pendiente'
    );

    assert.equal(
        pendiente.pago_id,
        null
    );

    // Operación descartada.

    const uuidDescartado = randomUUID();

    await prepararOperacionPendiente(

        escenario.cobrador,

        datos,

        uuidDescartado

    );

    const descarte = await descartarOperacion(

        escenario.administrador,

        escenario.cobrador,

        uuidDescartado,

        datos

    );

    assert.equal(
        descarte.status,
        200,
        JSON.stringify(descarte.body)
    );

    const descartada = await consultarOperacion(

        escenario.cobrador.id,

        uuidDescartado

    );

    assert.equal(
        descartada?.estado,
        'descartada'
    );

    assert.equal(
        descartada.pago_id,
        null
    );

    // Pendientes y descartes no generan ingresos.

    verificarTotalesCaja(

        await consultarCajaQA(escenario),

        0

    );

    // Registrar un único pago válido.

    const pago = await registrarPago(

        escenario.cobrador,

        datos,

        randomUUID()

    );

    assert.equal(
        pago.status,
        201,
        JSON.stringify(pago.body)
    );

    // Intentar registrar otro pago
    // utilizando el saldo anterior.

    const uuidDesactualizado = randomUUID();

    const desactualizado = await registrarPago(

        escenario.cobrador,

        datos,

        uuidDesactualizado

    );

    assert.equal(
        desactualizado.status,
        409,
        JSON.stringify(desactualizado.body)
    );

    assert.equal(
        desactualizado.body.codigo,
        'SALDO_DESACTUALIZADO'
    );

    const operacionDesactualizada =
        await consultarOperacion(

            escenario.cobrador.id,

            uuidDesactualizado

        );

    assert.equal(
        operacionDesactualizada?.estado,
        'desactualizada'
    );

    assert.equal(
        operacionDesactualizada.pago_id,
        null
    );

    // Cerrar la ruta.

    const cierre = await cerrarDiaQA(

        escenario.administrador,

        escenario

    );

    assert.equal(
        cierre.status,
        201,
        JSON.stringify(cierre.body)
    );

    // Generar una operación rechazada
    // utilizando el saldo correcto.

    const uuidRechazado = randomUUID();

    const rechazado = await registrarPago(

        escenario.cobrador,

        crearDatosPago(escenario, {
            saldo_esperado: '70000.00'
        }),

        uuidRechazado

    );

    assert.ok(
        rechazado.status >= 400 &&
        rechazado.status < 500,
        JSON.stringify(rechazado)
    );

    assert.equal(
        rechazado.body.codigo,
        'DIA_CERRADO'
    );

    const operacionRechazada =
        await consultarOperacion(

            escenario.cobrador.id,

            uuidRechazado

        );

    assert.equal(
        operacionRechazada?.estado,
        'rechazada'
    );

    assert.equal(
        operacionRechazada.pago_id,
        null
    );

    // Solo debe existir el pago confirmado.

    const pagos =
        await consultarPagosRutaQA(escenario);

    assert.equal(pagos.cantidad, 1);

    assert.equal(pagos.total, '30000.00');

    verificarTotalesCaja(

        await consultarCajaQA(escenario),

        30000

    );

    const cierrePersistido =
        await consultarCierreQA(escenario);

    assert.ok(cierrePersistido);

    assert.equal(
        Number(cierrePersistido.total_cobrado),
        30000
    );

    assert.equal(
        Number(cierrePersistido.caja_final),
        130000
    );

});


/* ========================================
   PRUEBA 3: MÉTODOS DE PAGO
======================================== */

test('Caja concilia correctamente todos los métodos de pago', async () => {

    const escenario =
        await crearEscenarioFinanciero();

    const casos = [

        {
            metodo_pago: 'efectivo',
            saldo_esperado: '100000.00'
        },

        {
            metodo_pago: 'transferencia',
            saldo_esperado: '70000.00'
        },

        {
            metodo_pago: 'otro',
            saldo_esperado: '40000.00'
        }

    ];

    for (const caso of casos) {

        const resultado = await registrarPago(

            escenario.cobrador,

            crearDatosPago(escenario, caso),

            randomUUID()

        );

        assert.equal(
            resultado.status,
            201,
            JSON.stringify(resultado.body)
        );

    }

    const pagos =
        await consultarPagosRutaQA(escenario);

    assert.equal(pagos.cantidad, 3);

    assert.equal(pagos.total, '90000.00');

    const estado =
        await consultarEstadoCuota(
            escenario.cuotaId
        );

    assert.equal(
        estado.saldo_pendiente,
        '10000.00'
    );

    const caja =
        await consultarCajaQA(escenario);

    verificarTotalesCaja(
        caja,
        90000
    );

    const respuestaCierre =
        await cerrarDiaQA(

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
        90000
    );

    assert.equal(
        Number(cierre.caja_final),
        190000
    );

});

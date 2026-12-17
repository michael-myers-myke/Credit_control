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
    solicitar,
    cerrarDiaQA,
    consultarCajaQA,
    consultarCierreQA,
    randomUUID
} = require('../helpers/pagosTestHelpers');

const {
    aCentavos
} = require('../../utils/dinero');


before(async () => {

    await iniciarEntorno();

    assert.equal(
        process.env.GASTOS_REGISTRO_QA,
        'true'
    );

});


after(cerrarEntorno);


// ========================================
// HELPERS DEL MÓDULO
// ========================================

const crearDatos = (escenario, cambios = {}) => ({

    ruta_id: escenario.rutaId,
    descripcion: 'Transporte ficticio QA',
    monto: '30000.00',
    categoria: 'Transporte',
    fecha_operacion: escenario.fecha,

    ...cambios

});


const registrar = (usuario, datos, uuid) => {

    return solicitar('/gastos', {
        usuario,
        method: 'POST',
        datos,
        idempotencyKey: uuid
    });

};


const verificar = (usuario, uuid) => {

    return solicitar(
        `/gastos/operaciones/${uuid}`,
        { usuario }
    );

};


const descartar = (
    escenario,
    uuid,
    datos
) => {

    return solicitar(
        `/gastos/operaciones/${escenario.cobrador.id}/${uuid}/descartar`,
        {
            usuario: escenario.administrador,
            method: 'PATCH',
            datos: {
                ...datos,
                motivo: 'Descarte ficticio de integración QA'
            }
        }
    );

};


const anular = (
    usuario,
    gastoId,
    motivo = 'Anulación ficticia de integración QA'
) => {

    return solicitar(
        `/gastos/${gastoId}/anular`,
        {
            usuario,
            method: 'PATCH',
            datos: { motivo }
        }
    );

};


const consultarGastos = async escenario => {

    const resultado = await solicitar(
        `/gastos?ruta_id=${escenario.rutaId}`,
        {
            usuario: escenario.administrador
        }
    );

    assert.equal(resultado.status, 200);

    return resultado.body;

};


const consultarSaldo = async escenario => {

    const caja = await consultarCajaQA(escenario);

    return (
        aCentavos(caja.movimientos) +
        aCentavos(caja.cobrado_acum) -
        aCentavos(caja.prestado_acum) -
        aCentavos(caja.gastos_acum)
    );

};


// ========================================
// REGISTRO Y VALIDACIONES
// ========================================

test('Registra gasto y descuenta el saldo de caja', async () => {

    const e = await crearEscenarioFinanciero();

    const saldoInicial = await consultarSaldo(e);

    assert.equal(saldoInicial, 10000000n);

    const resultado = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(
        resultado.status,
        201,
        JSON.stringify(resultado.body)
    );

    assert.equal(
        resultado.body.gasto.estado,
        'vigente'
    );

    assert.equal(
        await consultarSaldo(e),
        7000000n
    );

});


test('Permite consumir exactamente el saldo disponible', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await registrar(
        e.cobrador,
        crearDatos(e, {
            monto: '100000.00'
        }),
        randomUUID()
    );

    assert.equal(resultado.status, 201);

    assert.equal(
        await consultarSaldo(e),
        0n
    );

});


test('Rechaza saldo insuficiente y conserva la operación', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    const resultado = await registrar(
        e.cobrador,
        crearDatos(e, {
            monto: '100001.00'
        }),
        uuid
    );

    assert.equal(resultado.status, 409);

    assert.equal(
        resultado.body.codigo,
        'SALDO_INSUFICIENTE'
    );

    const operacion = await verificar(
        e.cobrador,
        uuid
    );

    assert.equal(
        operacion.body.estado,
        'rechazada'
    );

    assert.equal(
        (await consultarGastos(e)).length,
        0
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


test('Rechaza una categoría no autorizada', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await registrar(
        e.cobrador,
        crearDatos(e, {
            categoria: 'Desconocida'
        }),
        randomUUID()
    );

    assert.equal(resultado.status, 400);

    assert.equal(
        (await consultarGastos(e)).length,
        0
    );

});


// ========================================
// IDEMPOTENCIA Y RECUPERACIÓN
// ========================================

test('El mismo UUID no duplica gastos', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const primero = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    const segundo = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(primero.status, 201);
    assert.equal(segundo.status, 200);

    assert.equal(
        segundo.body.reutilizado,
        true
    );

    assert.equal(
        primero.body.gasto.id,
        segundo.body.gasto.id
    );

    assert.equal(
        (await consultarGastos(e)).length,
        1
    );

});


test('Rechaza reutilizar UUID con datos diferentes', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    const primero = await registrar(
        e.cobrador,
        crearDatos(e),
        uuid
    );

    assert.equal(primero.status, 201);

    const segundo = await registrar(
        e.cobrador,
        crearDatos(e, {
            monto: '40000.00'
        }),
        uuid
    );

    assert.equal(segundo.status, 409);

    assert.equal(
        segundo.body.codigo,
        'IDEMPOTENCIA_INCOMPATIBLE'
    );

});


test('Recupera un gasto registrado mediante su UUID', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        uuid
    );

    assert.equal(registro.status, 201);

    const resultado = await verificar(
        e.cobrador,
        uuid
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.estado,
        'registrada'
    );

    assert.equal(
        resultado.body.gasto.id,
        registro.body.gasto.id
    );

});


test('Un UUID desconocido no confirma un gasto', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await verificar(
        e.cobrador,
        randomUUID()
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.estado,
        'no_verificable'
    );

});


// ========================================
// DESCARTES
// ========================================

test('Descarta una operación rechazada', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    const datos = crearDatos(e, {
        monto: '150000.00'
    });

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(registro.status, 409);

    const resultado = await descartar(
        e,
        uuid,
        datos
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.estado,
        'descartada'
    );

    assert.equal(
        resultado.body.operacion.resuelto_por,
        e.administrador.id
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


test('Una operación descartada no puede registrar un gasto', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const descarte = await descartar(
        e,
        uuid,
        datos
    );

    assert.equal(descarte.status, 200);

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(registro.status, 409);

    assert.equal(
        registro.body.codigo,
        'OPERACION_DESCARTADA'
    );

    assert.equal(
        (await consultarGastos(e)).length,
        0
    );

});


test('No permite descartar una operación registrada', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(registro.status, 201);

    const resultado = await descartar(
        e,
        uuid,
        datos
    );

    assert.equal(resultado.status, 409);

    assert.equal(
        resultado.body.codigo,
        'OPERACION_REGISTRADA'
    );

});


// ========================================
// ANULACIONES
// ========================================

test('Anular un gasto restituye el saldo y conserva el historial', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    const resultado = await anular(
        e.administrador,
        registro.body.gasto.id
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.estado,
        'anulado'
    );

    assert.equal(
        resultado.body.anulado_por,
        e.administrador.id
    );

    assert.ok(resultado.body.anulado_en);

    const gastos = await consultarGastos(e);

    assert.equal(gastos.length, 1);

    assert.equal(
        gastos[0].estado,
        'anulado'
    );

    assert.equal(
        gastos[0].monto,
        '30000.00'
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


test('Un gasto anulado no puede anularse nuevamente', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    const id = registro.body.gasto.id;

    assert.equal(
        (await anular(e.administrador, id)).status,
        200
    );

    const segundo = await anular(
        e.administrador,
        id
    );

    assert.equal(segundo.status, 409);

    assert.equal(
        segundo.body.codigo,
        'GASTO_YA_ANULADO'
    );

});


test('Repetir UUID de gasto anulado no crea otro gasto', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(registro.status, 201);

    assert.equal(
        (
            await anular(
                e.administrador,
                registro.body.gasto.id
            )
        ).status,
        200
    );

    const repetido = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(repetido.status, 200);

    assert.equal(
        repetido.body.gasto.estado,
        'anulado'
    );

    assert.equal(
        (await consultarGastos(e)).length,
        1
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


test('Rechaza anulación con motivo demasiado corto', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    const resultado = await anular(
        e.administrador,
        registro.body.gasto.id,
        'Error'
    );

    assert.equal(resultado.status, 400);

    assert.equal(
        await consultarSaldo(e),
        7000000n
    );

});


// ========================================
// CIERRES
// ========================================

test('Un cierre vigente impide registrar gastos nuevos', async () => {

    const e = await crearEscenarioFinanciero();

    const cierre = await cerrarDiaQA(
        e.administrador,
        e
    );

    assert.equal(cierre.status, 201);

    const resultado = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(resultado.status, 409);

    assert.equal(
        resultado.body.codigo,
        'DIA_CERRADO'
    );

});


test('Un cierre vigente impide anular gastos', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    assert.equal(
        (
            await cerrarDiaQA(
                e.administrador,
                e
            )
        ).status,
        201
    );

    const resultado = await anular(
        e.administrador,
        registro.body.gasto.id
    );

    assert.equal(resultado.status, 409);

    assert.equal(
        resultado.body.codigo,
        'CIERRES_VIGENTES'
    );

    const cierre = await consultarCierreQA(e);

    assert.equal(
        cierre.total_gastos,
        '30000.00'
    );

    assert.equal(
        cierre.caja_final,
        '70000.00'
    );

});


test('Permite recuperar gasto registrado después del cierre', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    assert.equal(
        (
            await registrar(
                e.cobrador,
                datos,
                uuid
            )
        ).status,
        201
    );

    assert.equal(
        (
            await cerrarDiaQA(
                e.administrador,
                e
            )
        ).status,
        201
    );

    const resultado = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.reutilizado,
        true
    );

});


// ========================================
// CONCURRENCIA
// ========================================

test('Dos solicitudes simultáneas con el mismo UUID generan un gasto', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const resultados = await Promise.all([
        registrar(e.cobrador, datos, uuid),
        registrar(e.cobrador, datos, uuid)
    ]);

    assert.deepEqual(
        resultados
            .map(r => r.status)
            .sort((a, b) => a - b),
        [200, 201]
    );

    assert.equal(
        (await consultarGastos(e)).length,
        1
    );

});


test('Gastos concurrentes no producen saldo negativo', async () => {

    const e = await crearEscenarioFinanciero();

    const datos = crearDatos(e, {
        monto: '70000.00'
    });

    const resultados = await Promise.all([
        registrar(
            e.cobrador,
            datos,
            randomUUID()
        ),
        registrar(
            e.administrador,
            datos,
            randomUUID()
        )
    ]);

    assert.deepEqual(
        resultados
            .map(r => r.status)
            .sort((a, b) => a - b),
        [201, 409]
    );

    assert.equal(
        await consultarSaldo(e),
        3000000n
    );

    assert.equal(
        (await consultarGastos(e)).length,
        1
    );

});


test('Registro y descarte concurrentes tienen una resolución única', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();
    const datos = crearDatos(e);

    const [registro, descarte] = await Promise.all([
        registrar(e.cobrador, datos, uuid),
        descartar(e, uuid, datos)
    ]);

    const operacion = await verificar(
        e.cobrador,
        uuid
    );

    const gastos = await consultarGastos(e);

    if (registro.status === 201) {

        assert.equal(descarte.status, 409);

        assert.equal(
            operacion.body.estado,
            'registrada'
        );

        assert.equal(gastos.length, 1);

        assert.equal(
            await consultarSaldo(e),
            7000000n
        );

    } else {

        assert.equal(registro.status, 409);
        assert.equal(descarte.status, 200);

        assert.equal(
            operacion.body.estado,
            'descartada'
        );

        assert.equal(gastos.length, 0);

        assert.equal(
            await consultarSaldo(e),
            10000000n
        );

    }

});


// ========================================
// PERMISOS
// ========================================

test('Otro cobrador no puede registrar gastos en una ruta ajena', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await registrar(
        e.otroCobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(resultado.status, 404);

    assert.equal(
        (await consultarGastos(e)).length,
        0
    );

});


test('El asesor no puede registrar gastos', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await registrar(
        e.asesor,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(resultado.status, 403);

});


test('El cobrador no puede anular gastos', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    const resultado = await anular(
        e.cobrador,
        registro.body.gasto.id
    );

    assert.equal(resultado.status, 403);

});


test('Otro usuario no puede verificar una operación ajena', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    assert.equal(
        (
            await registrar(
                e.cobrador,
                crearDatos(e),
                uuid
            )
        ).status,
        201
    );

    const resultado = await verificar(
        e.otroCobrador,
        uuid
    );

    assert.equal(resultado.status, 200);

    assert.equal(
        resultado.body.estado,
        'no_verificable'
    );

});


test('El cobrador no puede consultar revisión administrativa', async () => {

    const e = await crearEscenarioFinanciero();

    const resultado = await solicitar(
        '/gastos/operaciones/revision',
        {
            usuario: e.cobrador
        }
    );

    assert.equal(resultado.status, 403);

});


test('El administrador puede consultar operaciones rechazadas', async () => {

    const e = await crearEscenarioFinanciero();
    const uuid = randomUUID();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e, {
            monto: '150000.00'
        }),
        uuid
    );

    assert.equal(registro.status, 409);

    const resultado = await solicitar(
        '/gastos/operaciones/revision',
        {
            usuario: e.administrador
        }
    );

    assert.equal(resultado.status, 200);

    // La lista tiene límite de 100.
    // Comprobar presencia si no está saturada.

    if (resultado.body.length < 100) {

        assert.ok(
            resultado.body.some(
                o =>
                    o.idempotency_key === uuid &&
                    o.estado === 'rechazada'
            )
        );

    }

});


test('Las escrituras quedan bloqueadas cuando QA está deshabilitado', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e),
        randomUUID()
    );

    assert.equal(registro.status, 201);

    const valorAnterior =
        process.env.GASTOS_REGISTRO_QA;

    try {

        process.env.GASTOS_REGISTRO_QA = 'false';

        const nuevo = await registrar(
            e.cobrador,
            crearDatos(e),
            randomUUID()
        );

        const anulacion = await anular(
            e.administrador,
            registro.body.gasto.id
        );

        const descarte = await descartar(
            e,
            randomUUID(),
            crearDatos(e)
        );

        assert.equal(nuevo.status, 403);
        assert.equal(anulacion.status, 403);
        assert.equal(descarte.status, 403);

        assert.equal(
            await consultarSaldo(e),
            7000000n
        );

        assert.equal(
            (await consultarGastos(e)).length,
            1
        );

    } finally {

        process.env.GASTOS_REGISTRO_QA =
            valorAnterior;

    }

});
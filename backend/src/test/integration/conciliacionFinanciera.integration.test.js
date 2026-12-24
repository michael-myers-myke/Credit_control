const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
    iniciarEntorno, cerrarEntorno, crearEscenarioFinanciero, solicitar,
    registrarPago, crearDatosPago, cerrarDiaQA, randomUUID
} = require('../helpers/pagosTestHelpers');
const { aCentavos } = require('../../utils/dinero');

before(iniciarEntorno);
after(cerrarEntorno);

test('Dashboard concilia con pagos, caja y cierre tras abonos y anulación de gastos', async () => {
    assert.equal(process.env.GASTOS_REGISTRO_QA, 'true');
    const e = await crearEscenarioFinanciero();
    const ruta = 'ruta_id=' + e.rutaId;
    const resumen = '/dashboard/resumen?periodo=hoy&comparar=ninguna&' + ruta;
    const get = async (url, usuario = e.administrador) => {
        const { status, body } = await solicitar(url, { usuario });
        assert.equal(status, 200, JSON.stringify(body));
        return body;
    };
    const conciliar = async (saldo, diferencia = null) => {
        const { actual, periodos } = await get(resumen);
        const caja = await get('/caja?' + ruta + '&fecha=' + e.fecha);
        // Este cobrador ficticio solo tiene la ruta del escenario.
        const pagos = await get('/pagos/resumen', e.cobrador);
        const gastos = await get('/gastos?' + ruta)
        const vigentes = gastos.filter(g => g.estado === 'vigente' && g.fecha === e.fecha)
        assert.equal(aCentavos(actual.general.gastos),
            vigentes.reduce((suma, g) => suma + aCentavos(g.monto), 0n))
        assert.equal(actual.rutas[0].rutaId, e.rutaId)
        assert.equal(periodos.actual.hasta, e.fecha)
        assert.equal(actual.rutas.length, 1);
        assert.equal(actual.rutas[0].caja.diferenciaCierre, diferencia);
        assert.equal(actual.caja.saldoFinal, saldo);
        assert.equal(actual.caja.saldoFinal, caja.caja_final);
        assert.equal(actual.caja.saldoInicial, caja.caja_inicial);
        assert.equal(actual.caja.netoPeriodo, caja.dia.neto);
        assert.equal(aCentavos(actual.general.recaudado), aCentavos(pagos.recaudado_hoy));
        for (const [campo, origen] of [
            ['recaudado', 'cobrado'], ['desembolsado', 'prestado'], ['gastos', 'gastos']
        ]) assert.equal(aCentavos(actual.general[campo]), aCentavos(caja.dia[origen]));
    };

    await conciliar('100000.00');
    const pago = await registrarPago(e.cobrador, crearDatosPago(e), randomUUID());
    assert.equal(pago.status, 201);
    const gasto = await solicitar('/gastos', {
        usuario: e.cobrador, method: 'POST', idempotencyKey: randomUUID(),
        datos: { ruta_id: e.rutaId, descripcion: 'Prueba de conciliación', monto: '5000.03',
            categoria: 'Transporte', fecha_operacion: e.fecha }
    });
    assert.equal(gasto.status, 201);
    await conciliar('124999.97');
    const anulacion = await solicitar('/gastos/' + gasto.body.gasto.id + '/anular', {
        usuario: e.administrador, method: 'PATCH', datos: { motivo: 'Anulación de prueba de conciliación' }
    });
    assert.equal(anulacion.status, 200);
    await conciliar('130000.00');
    const cierre = await cerrarDiaQA(e.administrador, e);
    assert.equal(cierre.status, 201);
    await conciliar(cierre.body.caja_final, '0.00');
    const limitado = await get(resumen, e.cobrador);
    assert.equal(limitado.actual.caja, undefined);
    assert.equal(limitado.actual.rutas[0].caja, undefined);
    const reapertura = await solicitar('/cierres/reabrir', {
        usuario: e.administrador, method: 'POST', datos: { ruta_id: e.rutaId, fecha: e.fecha }
    });
    assert.equal(reapertura.status, 200);
    await conciliar('130000.00');
});

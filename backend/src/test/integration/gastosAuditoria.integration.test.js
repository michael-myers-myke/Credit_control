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
    desactivarRuta,
    randomUUID
} = require('../helpers/pagosTestHelpers');

const {
    aCentavos
} = require('../../utils/dinero');


let pool;


// ========================================
// CONFIGURACIÓN SEGURA
// ========================================

before(async () => {

    await iniciarEntorno();

    assert.equal(
        process.env.GASTOS_REGISTRO_QA,
        'true'
    );

    pool = require('../../db/pool');

    const resultado = await pool.query(`
        SELECT current_database() AS nombre
    `);

    assert.equal(
        resultado.rows[0].nombre,
        'db_rapi_credito_test'
    );

});


after(cerrarEntorno);


// ========================================
// HELPERS DE AUDITORÍA
// ========================================

const MOTIVO =
    'Anulación ficticia de auditoría financiera QA';


const crearDatos = (escenario, cambios = {}) => ({

    ruta_id: escenario.rutaId,

    descripcion: 'Gasto ficticio auditoría QA',

    monto: '30000.00',

    categoria: 'Transporte',

    fecha_operacion: escenario.fecha,

    ...cambios

});


const registrar = (
    usuario,
    datos,
    uuid = randomUUID()
) => solicitar('/gastos', {

    usuario,

    method: 'POST',

    datos,

    idempotencyKey: uuid

});


const anular = (
    usuario,
    gastoId,
    motivo = MOTIVO
) => solicitar(`/gastos/${gastoId}/anular`, {

    usuario,

    method: 'PATCH',

    datos: { motivo }

});


const verificar = (
    usuario,
    uuid
) => solicitar(`/gastos/operaciones/${uuid}`, {

    usuario

});


const exigirEstado = (
    respuesta,
    estado
) => {

    assert.equal(
        respuesta.status,
        estado,
        JSON.stringify(respuesta.body)
    );

};


const consultarSaldo = async escenario => {

    const caja = await consultarCajaQA(
        escenario
    );

    return (
        aCentavos(caja.movimientos)
        + aCentavos(caja.cobrado_acum)
        - aCentavos(caja.prestado_acum)
        - aCentavos(caja.gastos_acum)
    );

};


const consultarGastosDB = async escenario => {

    const resultado = await pool.query(`

        SELECT
            *,
            monto::text AS monto,

            TO_CHAR(
                fecha,
                'YYYY-MM-DD'
            ) AS fecha

        FROM gastos

        WHERE ruta_id = $1

        ORDER BY id

    `, [escenario.rutaId]);

    return resultado.rows;

};


const consultarOperacionDB = async (
    usuarioId,
    uuid
) => {

    const resultado = await pool.query(`

        SELECT *

        FROM gastos_operaciones

        WHERE usuario_id = $1
            AND idempotency_key = $2

    `, [
        usuarioId,
        uuid
    ]);

    return resultado.rows[0] ?? null;

};


const obtenerFechaAnterior = async fecha => {

    const resultado = await pool.query(`

        SELECT TO_CHAR(
            $1::date - 1,
            'YYYY-MM-DD'
        ) AS fecha

    `, [fecha]);

    return resultado.rows[0].fecha;

};


// Preparación exclusiva de datos históricos QA.
// No representa una operación disponible
// para los usuarios de la aplicación.

const insertarGastoHistorico = async (
    escenario,
    fecha,
    monto = '30000.00'
) => {

    const resultado = await pool.query(`

        INSERT INTO gastos (
            ruta_id,
            usuario_id,
            descripcion,
            monto,
            categoria,
            fecha
        )

        VALUES (
            $1,
            $2,
            'Gasto histórico ficticio QA',
            $3,
            'transporte',
            $4
        )

        RETURNING id

    `, [
        escenario.rutaId,
        escenario.cobrador.id,
        monto,
        fecha
    ]);

    return resultado.rows[0].id;

};


// Trasladar la base y el crédito ficticios
// al día anterior para preparar un escenario
// contable histórico consistente.

const prepararContextoHistorico = async (
    escenario,
    fecha
) => {

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        await client.query(`

            UPDATE caja_movimientos

            SET fecha = $2

            WHERE ruta_id = $1
                AND tipo = 'base_inicial'

        `, [
            escenario.rutaId,
            fecha
        ]);

        await client.query(`

            UPDATE creditos

            SET fecha_desembolso = $2

            WHERE id = $1

        `, [
            escenario.creditoId,
            fecha
        ]);

        await client.query(`

            UPDATE cuotas

            SET fecha_vencimiento = $2::date + 1

            WHERE credito_id = $1

        `, [
            escenario.creditoId,
            fecha
        ]);

        await client.query('COMMIT');

    } catch (error) {

        await client.query('ROLLBACK');

        throw error;

    } finally {

        client.release();

    }

};


// ========================================
// AF-01: CIERRES POSTERIORES
// ========================================

test('AF-01: Un cierre posterior impide anular un gasto histórico', async () => {

    const e = await crearEscenarioFinanciero();

    const ayer = await obtenerFechaAnterior(
        e.fecha
    );

    await prepararContextoHistorico(
        e,
        ayer
    );

    const gastoId = await insertarGastoHistorico(
        e,
        ayer
    );

    const cierre = await cerrarDiaQA(
        e.administrador,
        e
    );

    exigirEstado(cierre, 201);

    const cierreOriginal =
        await consultarCierreQA(e);

    assert.equal(
        cierreOriginal.caja_final,
        '70000.00'
    );

    // El gasto pertenece a ayer.
    // El cierre pertenece a hoy.

    const resultado = await anular(
        e.administrador,
        gastoId
    );

    exigirEstado(resultado, 409);

    assert.equal(
        resultado.body.codigo,
        'CIERRES_VIGENTES'
    );

    const gastos = await consultarGastosDB(e);

    assert.equal(gastos.length, 1);

    assert.equal(
        gastos[0].estado,
        'vigente'
    );

    assert.equal(
        gastos[0].anulado_por,
        null
    );

    assert.deepEqual(
        await consultarCierreQA(e),
        cierreOriginal
    );

});


// ========================================
// AF-02: REGISTRO Y CIERRE
// ========================================

test('AF-02: Registro y cierre concurrentes mantienen consistencia contable', async () => {

    const e = await crearEscenarioFinanciero();

    const uuid = randomUUID();

    const [registro, cierre] =
        await Promise.all([

            registrar(
                e.cobrador,
                crearDatos(e),
                uuid
            ),

            cerrarDiaQA(
                e.administrador,
                e
            )

        ]);

    exigirEstado(cierre, 201);

    const cierreDB = await consultarCierreQA(e);

    const gastos = await consultarGastosDB(e);

    const operacion = await consultarOperacionDB(
        e.cobrador.id,
        uuid
    );

    if (registro.status === 201) {

        assert.equal(gastos.length, 1);

        assert.equal(
            operacion.estado,
            'registrada'
        );

        assert.equal(
            cierreDB.total_gastos,
            '30000.00'
        );

        assert.equal(
            cierreDB.caja_final,
            '70000.00'
        );

    } else {

        exigirEstado(registro, 409);

        assert.equal(
            registro.body.codigo,
            'DIA_CERRADO'
        );

        assert.equal(gastos.length, 0);

        assert.equal(
            operacion.estado,
            'rechazada'
        );

        assert.equal(
            cierreDB.total_gastos,
            '0.00'
        );

        assert.equal(
            cierreDB.caja_final,
            '100000.00'
        );

    }

    assert.equal(
        await consultarSaldo(e),
        aCentavos(cierreDB.caja_final)
    );

});


// ========================================
// AF-03: ANULACIÓN Y CIERRE
// ========================================

test('AF-03: Anulación y cierre concurrentes no alteran cierres confirmados', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e)
    );

    exigirEstado(registro, 201);

    const gastoId = registro.body.gasto.id;

    const [anulacion, cierre] =
        await Promise.all([

            anular(
                e.administrador,
                gastoId
            ),

            cerrarDiaQA(
                e.cobrador,
                e
            )

        ]);

    exigirEstado(cierre, 201);

    const gastos = await consultarGastosDB(e);

    const cierreDB = await consultarCierreQA(e);

    assert.equal(gastos.length, 1);

    if (anulacion.status === 200) {

        assert.equal(
            gastos[0].estado,
            'anulado'
        );

        assert.equal(
            cierreDB.total_gastos,
            '0.00'
        );

        assert.equal(
            cierreDB.caja_final,
            '100000.00'
        );

    } else {

        exigirEstado(anulacion, 409);

        assert.equal(
            anulacion.body.codigo,
            'CIERRES_VIGENTES'
        );

        assert.equal(
            gastos[0].estado,
            'vigente'
        );

        assert.equal(
            cierreDB.total_gastos,
            '30000.00'
        );

        assert.equal(
            cierreDB.caja_final,
            '70000.00'
        );

    }

    assert.equal(
        await consultarSaldo(e),
        aCentavos(cierreDB.caja_final)
    );

});


// ========================================
// AF-04: ANULACIONES CONCURRENTES
// ========================================

test('AF-04: Dos anulaciones concurrentes restituyen el saldo una sola vez', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e)
    );

    exigirEstado(registro, 201);

    // Segundo administrador activo ficticio.
    const otroAdmin = (

        await pool.query(`

            INSERT INTO usuarios (
                nombre,
                email,
                password_hash,
                rol
            )

            VALUES (
                'Administrador ficticio QA',
                $1,
                'hash-ficticio-no-utilizable',
                'admin'
            )

            RETURNING id, rol

        `, [
            `qa-${randomUUID()}@example.invalid`
        ])

    ).rows[0];

    const gastoId = registro.body.gasto.id;

    const resultados = await Promise.all([

        anular(
            e.administrador,
            gastoId,
            'Primer motivo ficticio de auditoría'
        ),

        anular(
            otroAdmin,
            gastoId,
            'Segundo motivo ficticio de auditoría'
        )

    ]);

    assert.deepEqual(

        resultados
            .map(r => r.status)
            .sort((a, b) => a - b),

        [200, 409]

    );

    const ganadora = resultados.find(
        r => r.status === 200
    );

    const rechazada = resultados.find(
        r => r.status === 409
    );

    assert.equal(
        rechazada.body.codigo,
        'GASTO_YA_ANULADO'
    );

    const gastos = await consultarGastosDB(e);

    assert.equal(gastos.length, 1);

    assert.equal(
        gastos[0].estado,
        'anulado'
    );

    assert.equal(
        gastos[0].anulado_por,
        ganadora.body.anulado_por
    );

    assert.equal(
        gastos[0].motivo_anulacion,
        ganadora.body.motivo_anulacion
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


// ========================================
// AF-05: GASTO Y DESEMBOLSO
// ========================================

test('AF-05: Gasto y desembolso concurrentes no generan saldo negativo', async () => {

    const e = await crearEscenarioFinanciero();

    // Crear un segundo cliente ficticio para
    // no depender de reglas sobre créditos
    // simultáneos del cliente original.

    const cliente = (

        await pool.query(`

            INSERT INTO clientes (
                ruta_id,
                creado_por,
                documento,
                nombre
            )

            VALUES (
                $1,
                $2,
                $3,
                'Segundo cliente ficticio QA'
            )

            RETURNING id

        `, [

            e.rutaId,

            e.administrador.id,

            `QA-${randomUUID()
                .replace(/-/g, '')
                .slice(0, 17)}`

        ])

    ).rows[0];

    const [gasto, credito] =
        await Promise.all([

            registrar(
                e.cobrador,
                crearDatos(e, {
                    monto: '70000.00'
                })
            ),

            solicitar('/creditos', {

                usuario: e.administrador,

                method: 'POST',

                idempotencyKey: randomUUID(),

                datos: {

                    cliente_id: cliente.id,

                    monto: '70000.00',

                    tasa_interes: '10.00',

                    num_cuotas: 10,

                    periodicidad: 'semanal',

                    fecha_desembolso: e.fecha

                }

            })

        ]);

    assert.deepEqual(

        [gasto.status, credito.status]
            .sort((a, b) => a - b),

        [201, 409],

        JSON.stringify({ gasto, credito })

    );

    const gastos = await consultarGastosDB(e);

    const creditos = await pool.query(`

        SELECT COUNT(*)::int AS cantidad

        FROM creditos

        WHERE cliente_id = $1

    `, [cliente.id]);

    assert.equal(
        gastos.length,
        gasto.status === 201 ? 1 : 0
    );

    assert.equal(
        creditos.rows[0].cantidad,
        credito.status === 201 ? 1 : 0
    );

    assert.equal(
        await consultarSaldo(e),
        3000000n
    );

});


// ========================================
// AF-06: GASTO Y RETIRO
// ========================================

test('AF-06: Gasto y retiro concurrentes respetan el saldo disponible', async () => {

    const e = await crearEscenarioFinanciero();

    const [gasto, retiro] =
        await Promise.all([

            registrar(
                e.cobrador,
                crearDatos(e, {
                    monto: '70000.00'
                })
            ),

            solicitar('/caja/movimientos', {

                usuario: e.administrador,

                method: 'POST',

                datos: {

                    ruta_id: e.rutaId,

                    tipo: 'retiro',

                    monto: '70000.00',

                    descripcion:
                        'Retiro ficticio de auditoría QA'

                }

            })

        ]);

    assert.deepEqual(

        [gasto.status, retiro.status]
            .sort((a, b) => a - b),

        [201, 409],

        JSON.stringify({ gasto, retiro })

    );

    const movimientos = await pool.query(`

        SELECT COUNT(*)::int AS cantidad

        FROM caja_movimientos

        WHERE ruta_id = $1
            AND tipo = 'retiro'

    `, [e.rutaId]);

    assert.equal(
        movimientos.rows[0].cantidad,
        retiro.status === 201 ? 1 : 0
    );

    assert.equal(
        (await consultarGastosDB(e)).length,
        gasto.status === 201 ? 1 : 0
    );

    assert.equal(
        await consultarSaldo(e),
        3000000n
    );

});


// ========================================
// AF-07: RUTAS INACTIVAS
// ========================================

test('AF-07: Ruta inactiva bloquea escrituras pero permite recuperar un gasto', async () => {

    const e = await crearEscenarioFinanciero();

    const uuid = randomUUID();

    const datos = crearDatos(e);

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    exigirEstado(registro, 201);

    // Preparación directa de un escenario
    // ficticio de ruta inactiva.

    await desactivarRuta(e.rutaId);

    const nuevo = await registrar(
        e.cobrador,
        datos
    );

    exigirEstado(nuevo, 409);

    assert.equal(
        nuevo.body.codigo,
        'RUTA_INACTIVA'
    );

    const anulacion = await anular(
        e.administrador,
        registro.body.gasto.id
    );

    exigirEstado(anulacion, 409);

    assert.equal(
        anulacion.body.codigo,
        'RUTA_INACTIVA'
    );

    const recuperacion = await verificar(
        e.cobrador,
        uuid
    );

    exigirEstado(recuperacion, 200);

    assert.equal(
        recuperacion.body.estado,
        'registrada'
    );

    assert.equal(
        recuperacion.body.gasto.id,
        registro.body.gasto.id
    );

    const repetido = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    exigirEstado(repetido, 200);

    assert.equal(
        (await consultarGastosDB(e)).length,
        1
    );

});


// ========================================
// AF-08: REASIGNACIÓN DE COBRADOR
// ========================================

test('AF-08: El antiguo cobrador recibe únicamente confirmación mínima', async () => {

    const e = await crearEscenarioFinanciero();

    const uuid = randomUUID();

    const datos = crearDatos(e);

    const registro = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    exigirEstado(registro, 201);

    // Simular reasignación ya realizada.

    await pool.query(`

        UPDATE rutas

        SET cobrador_id = $2

        WHERE id = $1

    `, [
        e.rutaId,
        e.otroCobrador.id
    ]);

    const anterior = await verificar(
        e.cobrador,
        uuid
    );

    exigirEstado(anterior, 200);

    assert.equal(
        anterior.body.estado,
        'registrada'
    );

    assert.equal(
        anterior.body.acceso_gasto,
        false
    );

    assert.equal(
        anterior.body.gasto,
        undefined
    );

    assert.deepEqual(
        anterior.body.operacion,
        {
            usuario_id: e.cobrador.id,
            idempotency_key: uuid,
            estado: 'registrada'
        }
    );

    const repetido = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    exigirEstado(repetido, 404);

    const nuevoPropietario = await verificar(
        e.otroCobrador,
        uuid
    );

    exigirEstado(nuevoPropietario, 200);

    assert.equal(
        nuevoPropietario.body.estado,
        'no_verificable'
    );

});


// ========================================
// AF-09: FECHA DESACTUALIZADA
// ========================================

test('AF-09: Una operación de ayer no registra gastos en el día actual', async () => {

    const e = await crearEscenarioFinanciero();

    const ayer = await obtenerFechaAnterior(
        e.fecha
    );

    const uuid = randomUUID();

    const resultado = await registrar(

        e.cobrador,

        crearDatos(e, {
            fecha_operacion: ayer
        }),

        uuid

    );

    exigirEstado(resultado, 409);

    assert.equal(
        resultado.body.codigo,
        'FECHA_OPERACION_DESACTUALIZADA'
    );

    const operacion = await verificar(
        e.cobrador,
        uuid
    );

    exigirEstado(operacion, 200);

    assert.equal(
        operacion.body.estado,
        'rechazada'
    );

    assert.equal(
        operacion.body.operacion.fecha_operacion,
        ayer
    );

    assert.equal(
        (await consultarGastosDB(e)).length,
        0
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


// ========================================
// AF-10: GASTOS HISTÓRICOS
// ========================================

test('AF-10: Los gastos históricos sin UUID conservan su información original', async () => {

    const e = await crearEscenarioFinanciero();

    const gastoId = await insertarGastoHistorico(
        e,
        e.fecha
    );

    const original = (
        await consultarGastosDB(e)
    )[0];

    assert.equal(
        original.idempotency_key,
        null
    );

    assert.equal(
        original.estado,
        'vigente'
    );

    assert.equal(
        await consultarSaldo(e),
        7000000n
    );

    const historial = await solicitar(

        `/gastos?ruta_id=${e.rutaId}&categoria=Transporte`,

        { usuario: e.administrador }

    );

    exigirEstado(historial, 200);

    assert.equal(
        historial.body.length,
        1
    );

    assert.equal(
        historial.body[0].id,
        gastoId
    );

    const resultado = await anular(
        e.administrador,
        gastoId
    );

    exigirEstado(resultado, 200);

    const anulado = (
        await consultarGastosDB(e)
    )[0];

    const camposOriginales = [

        'id',
        'ruta_id',
        'usuario_id',
        'descripcion',
        'monto',
        'categoria',
        'fecha',
        'creado_en',
        'idempotency_key'

    ];

    for (const campo of camposOriginales) {

        assert.deepEqual(
            anulado[campo],
            original[campo],
            `Se modificó el campo ${campo}`
        );

    }

    assert.equal(
        anulado.estado,
        'anulado'
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


// ========================================
// AF-11: SALDO MÍNIMO HISTÓRICO
// ========================================

test('AF-11: El saldo mínimo histórico excluye gastos anulados', async () => {

    const e = await crearEscenarioFinanciero();

    const ayer = await obtenerFechaAnterior(
        e.fecha
    );

    await prepararContextoHistorico(
        e,
        ayer
    );

    const gastoId = await insertarGastoHistorico(
        e,
        ayer
    );

    const {
        obtenerSaldoMinimoDesdeFecha
    } = require('../../models/cajaModel');

    const saldoMinimoOriginal =
        await obtenerSaldoMinimoDesdeFecha(
            e.rutaId,
            ayer,
            e.fecha,
            pool
        );

    assert.equal(
        aCentavos(saldoMinimoOriginal),
        7000000n
    );

    const resultado = await anular(
        e.administrador,
        gastoId
    );

    exigirEstado(resultado, 200);

    const saldoMinimoActual =
        await obtenerSaldoMinimoDesdeFecha(
            e.rutaId,
            ayer,
            e.fecha,
            pool
        );

    assert.equal(
        aCentavos(saldoMinimoActual),
        10000000n
    );

    const cajaAyer = await consultarCajaQA({
        ...e,
        fecha: ayer
    });

    assert.equal(
        aCentavos(cajaAyer.gastos_acum),
        0n
    );

    assert.equal(
        aCentavos(cajaAyer.gastos_dia),
        0n
    );

    assert.equal(
        await consultarSaldo(e),
        10000000n
    );

});


// ========================================
// AF-12: REVISIÓN ADMINISTRATIVA
// ========================================

test('AF-12: La revisión administrativa devuelve las primeras 100 operaciones elegibles', async () => {

    const e = await crearEscenarioFinanciero();

    const uuid = randomUUID();

    const registro = await registrar(

        e.cobrador,

        crearDatos(e, {
            monto: '150000.00'
        }),

        uuid

    );

    exigirEstado(registro, 409);

    const operacion = await consultarOperacionDB(
        e.cobrador.id,
        uuid
    );

    assert.equal(
        operacion.estado,
        'rechazada'
    );

    // Obtener independientemente la lista
    // que corresponde al límite actual.

    const esperado = await pool.query(`

        SELECT id

        FROM gastos_operaciones

        WHERE estado IN (
            'pendiente',
            'rechazada'
        )

        ORDER BY creado_en ASC, id ASC

        LIMIT 100

    `);

    const respuesta = await solicitar(

        '/gastos/operaciones/revision',

        { usuario: e.administrador }

    );

    exigirEstado(respuesta, 200);

    assert.ok(
        Array.isArray(respuesta.body)
    );

    assert.deepEqual(

        respuesta.body.map(o => o.id),

        esperado.rows.map(o => o.id)

    );

    for (const o of respuesta.body) {

        assert.ok(
            ['pendiente', 'rechazada']
                .includes(o.estado)
        );

    }

    // Verificar individualmente la operación
    // incluso cuando la lista está saturada.

    const individual = await verificar(
        e.cobrador,
        uuid
    );

    exigirEstado(individual, 200);

    assert.equal(
        individual.body.estado,
        'rechazada'
    );

    assert.equal(
        individual.body.operacion.idempotency_key,
        uuid
    );

});


// ========================================
// AF-13: RECUPERACIÓN HISTÓRICA
// ========================================

test('AF-13: Un gasto confirmado anteriormente puede recuperarse sin duplicarse', async () => {

    const e = await crearEscenarioFinanciero();

    const ayer = await obtenerFechaAnterior(
        e.fecha
    );

    await prepararContextoHistorico(
        e,
        ayer
    );

    const uuid = randomUUID();

    const datos = crearDatos(e, {
        fecha_operacion: ayer
    });

    // Preparar una operación registrada
    // correspondiente al día anterior.

    const client = await pool.connect();

    let gastoId;

    try {

        await client.query('BEGIN');

        const gasto = await client.query(`

            INSERT INTO gastos (
                ruta_id,
                usuario_id,
                descripcion,
                monto,
                categoria,
                fecha,
                idempotency_key
            )

            VALUES (
                $1, $2, $3, $4, $5, $6, $7
            )

            RETURNING id

        `, [

            e.rutaId,
            e.cobrador.id,
            datos.descripcion,
            datos.monto,
            datos.categoria,
            ayer,
            uuid

        ]);

        gastoId = gasto.rows[0].id;

        await client.query(`

            INSERT INTO gastos_operaciones (
                usuario_id,
                idempotency_key,
                ruta_id,
                descripcion,
                monto,
                categoria,
                fecha_operacion,
                estado,
                gasto_id
            )

            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, 'registrada', $8
            )

        `, [

            e.cobrador.id,
            uuid,
            e.rutaId,
            datos.descripcion,
            datos.monto,
            datos.categoria,
            ayer,
            gastoId

        ]);

        await client.query('COMMIT');

    } catch (error) {

        await client.query('ROLLBACK');

        throw error;

    } finally {

        client.release();

    }

    const recuperacion = await verificar(
        e.cobrador,
        uuid
    );

    exigirEstado(recuperacion, 200);

    assert.equal(
        recuperacion.body.estado,
        'registrada'
    );

    assert.equal(
        recuperacion.body.gasto.id,
        gastoId
    );

    const repetido = await registrar(
        e.cobrador,
        datos,
        uuid
    );

    exigirEstado(repetido, 200);

    assert.equal(
        repetido.body.reutilizado,
        true
    );

    assert.equal(
        repetido.body.gasto.fecha,
        ayer
    );

    assert.equal(
        (await consultarGastosDB(e)).length,
        1
    );

    assert.equal(
        await consultarSaldo(e),
        7000000n
    );

});


// ========================================
// AF-14: AISLAMIENTO DEL HISTORIAL
// ========================================

test('AF-14: La reasignación conserva el historial y restringe al antiguo cobrador', async () => {

    const e = await crearEscenarioFinanciero();

    const registro = await registrar(
        e.cobrador,
        crearDatos(e)
    );

    exigirEstado(registro, 201);

    await pool.query(`

        UPDATE rutas

        SET cobrador_id = $2

        WHERE id = $1

    `, [
        e.rutaId,
        e.otroCobrador.id
    ]);

    const endpoint =
        `/gastos?ruta_id=${e.rutaId}`;

    const anterior = await solicitar(
        endpoint,
        { usuario: e.cobrador }
    );

    const nuevo = await solicitar(
        endpoint,
        { usuario: e.otroCobrador }
    );

    const administrador = await solicitar(
        endpoint,
        { usuario: e.administrador }
    );

    exigirEstado(anterior, 200);
    exigirEstado(nuevo, 200);
    exigirEstado(administrador, 200);

    assert.equal(anterior.body.length, 0);

    assert.equal(nuevo.body.length, 1);

    assert.equal(
        administrador.body.length,
        1
    );

    assert.equal(
        nuevo.body[0].usuario_id,
        e.cobrador.id
    );

    assert.equal(
        nuevo.body[0].id,
        registro.body.gasto.id
    );

});
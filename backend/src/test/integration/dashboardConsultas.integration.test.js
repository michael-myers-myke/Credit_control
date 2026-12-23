const {

    test,

    before,

    after

} = require('node:test');


const assert = require('node:assert/strict');


const {

    PGlite

} = require('@electric-sql/pglite');


const {

    consultarBaseDashboard

} = require('../../models/dashboardConsultas');


const {

    resumirRuta

} = require('../../utils/dashboardFinanzas');


const {

    resumirAnulaciones

} = require('../../utils/dashboardAnulaciones');


const {

    obtenerEvolucion

} = require('../../services/dashboardEvolucionService');


const {

    aCentavos,

    aTexto

} = require('../../utils/dinero');


const {
    consultarCapitalDias
} = require('../../models/dashboardCapital');

const {
    calcularRendimiento
} = require('../../utils/dashboardRendimiento');

const {
    obtenerRendimiento,
    compararRuta
} = require('../../services/dashboardRendimientoService');


// ==========================================
// BASE DE DATOS TEMPORAL
// ==========================================

const db = new PGlite();


// ==========================================
// USUARIOS DE PRUEBA
// ==========================================

const admin = {

    id: 1,

    rol: 'admin'

};


const cobrador = {

    id: 8,

    rol: 'cobrador'

};


// ==========================================
// PERIODO DE PRUEBA
// ==========================================

const enero = {

    desde: '2026-01-01',

    hasta: '2026-01-31'

};


// ==========================================
// PREPARAR BASE DE DATOS
// ==========================================

before(async () => {

    await db.exec(`

        -- ==================================
        -- TABLAS TEMPORALES DE PRUEBA
        -- ==================================

        CREATE TABLE cierres_dia(

            ruta_id int,

            fecha date,

            caja_final numeric,

            reabierto_en timestamptz

        );


        CREATE TABLE rutas(

            id int,

            nombre text,

            cobrador_id int

        );


        CREATE TABLE creditos(

            id int,

            ruta_id int,

            monto numeric,

            fecha_desembolso date,

            estado text,

            tipo_cancelacion text

        );


        CREATE TABLE cuotas(

            id int,

            credito_id int,

            valor numeric

        );


        CREATE TABLE pagos(

            cuota_id int,

            monto numeric,

            fecha_pago timestamptz

        );


        CREATE TABLE caja_movimientos(

            credito_id int,

            ruta_id int,

            tipo text,

            fecha date,

            monto numeric

        );


        CREATE TABLE gastos(

            ruta_id int,

            monto numeric,

            estado text,

            fecha date

        );


        -- ==================================
        -- RUTAS DE PRUEBA
        -- ==================================

        INSERT INTO rutas VALUES

            (1, 'Norte', 8),

            (2, 'Sur', 9);


        -- ==================================
        -- CRÉDITOS
        -- ==================================

        INSERT INTO creditos VALUES

            (
                1,
                1,
                100,
                '2025-12-01',
                'pagado',
                NULL
            ),

            (
                2,
                1,
                200,
                '2026-01-15',
                'cancelado',
                'devolucion_completa'
            ),

            (
                3,
                1,
                300,
                '2026-01-15',
                'cancelado',
                'error_registro'
            );


        -- ==================================
        -- CUOTAS
        -- ==================================

        INSERT INTO cuotas VALUES

            (1, 1, 120);


        -- ==================================
        -- PAGOS PARCIALES
        -- ==================================

        INSERT INTO pagos VALUES

            (
                1,
                90,
                '2026-01-01 04:59:59+00'
            ),

            (
                1,
                15,
                '2026-01-01 05:00:00+00'
            ),

            (
                1,
                10,
                '2026-02-01 04:59:59+00'
            ),

            (
                1,
                5,
                '2026-02-01 05:00:00+00'
            );


        -- ==================================
        -- DEVOLUCIÓN COMPLETA
        -- ==================================

        ALTER TABLE pagos

            ADD COLUMN ruta_id int DEFAULT 1;

        INSERT INTO caja_movimientos VALUES

            (
                2,
                1,
                'devolucion',
                '2026-02-01',
                200
            );


        -- ==================================
        -- GASTOS VIGENTES Y ANULADOS
        -- ==================================

        INSERT INTO gastos VALUES

            (
                1,
                4,
                'vigente',
                '2026-01-31'
            ),

            (
                1,
                50,
                'anulado',
                '2026-01-15'
            );

    `);

});


// ==========================================
// CERRAR BASE DE DATOS TEMPORAL
// ==========================================

after(() => db.close());


// ==========================================
// PRUEBA 1
// CUOTAS, PAGOS Y GASTOS
// ==========================================

test(
    'cuotas, pagos, gastos y corte de Colombia',

    async () => {


        const [r, sur] =

            await consultarBaseDashboard(

                db,

                admin,

                enero

            );


        // Una sola fila para el crédito normal.

        assert.equal(

            r.creditos.length,

            1

        );


        // El valor contractual no se multiplica
        // por la cantidad de pagos.

        assert.equal(

            r.creditos[0].totalCredito,

            '120'

        );


        // Pagos realizados antes de enero.

        assert.equal(

            r.creditos[0].pagadoAntes,

            '90'

        );


        // Pagos realizados durante enero.

        assert.equal(

            r.creditos[0].pagadoPeriodo,

            '25'

        );


        // Integrar con la utilidad financiera.

        assert.equal(

            resumirRuta(

                r.creditos,

                r.gastos

            ).resultadoOperativo,

            '11.00'

        );


        // La segunda ruta no tiene créditos.

        assert.deepEqual(

            sur.creditos,

            []

        );

    }

);


// ==========================================
// PRUEBA 2
// ANULACIONES Y DEVOLUCIONES
// ==========================================

test(
    'devolución posterior y error de registro',

    async () => {


        const [r] =

            await consultarBaseDashboard(

                db,

                admin,

                enero

            );


        assert.equal(

            r.anulados.length,

            2

        );


        const a = resumirAnulaciones(

            r.anulados,

            enero.desde,

            enero.hasta

        );


        // El crédito fue desembolsado en enero
        // y devuelto en febrero.

        assert.equal(

            a.capitalPendienteAlCorte,

            '200.00'

        );


        assert.equal(

            a.capitalDevuelto,

            '0.00'

        );

    }

);


// ==========================================
// PRUEBA 3
// AISLAMIENTO ENTRE COBRADORES
// ==========================================

test(
    'solo rutas asignadas',

    async () => {


        const rutas =

            await consultarBaseDashboard(

                db,

                cobrador,

                enero

            );


        assert.deepEqual(

            rutas.map(r => r.rutaId),

            [1]

        );


        // Intentar consultar una ruta que
        // pertenece a otro cobrador.

        const otra =

            await consultarBaseDashboard(

                db,

                cobrador,

                {

                    ...enero,

                    rutaId: 2

                }

            );


        assert.deepEqual(

            otra,

            []

        );

    }

);


// ==========================================
// PRUEBA 4
// VALIDACIÓN DE USUARIO Y PERIODO
// ==========================================

test(
    'rechaza rol y periodo inválidos',

    async () => {


        await assert.rejects(

            consultarBaseDashboard(

                db,

                {

                    id: 1,

                    rol: 'otro'

                },

                enero

            )

        );


        await assert.rejects(

            consultarBaseDashboard(

                db,

                admin,

                {

                    ...enero,

                    hasta: '2026-01-00'

                }

            )

        );

    }

);


// ==========================================
// PRUEBA 5
// CONSOLIDACIÓN ENTRE PERIODOS
// ==========================================

test(
    'consolida la devolución entre enero y febrero',

    async () => {


        const {

            consolidarPeriodo

        } = require('../../utils/dashboardConsolidacion');


        // Periodo de febrero.

        const febrero = {

            desde: '2026-02-01',

            hasta: '2026-02-28'

        };


        // Obtener datos directamente desde
        // PostgreSQL y consolidar resultados.

        const obtener = async p =>

            consolidarPeriodo(

                await consultarBaseDashboard(

                    db,

                    admin,

                    p

                ),

                p

            ).general;


        // Consultar ambos periodos.

        const a = await obtener(enero);

        const b = await obtener(febrero);


        // ==================================
        // RESULTADOS DE ENERO
        // ==================================

        assert.equal(

            a.desembolsado,

            '200.00'

        );


        assert.equal(

            a.capitalPendienteAlCorte,

            '200.00'

        );


        assert.equal(

            a.capitalDevuelto,

            '0.00'

        );


        // ==================================
        // RESULTADOS DE FEBRERO
        // ==================================

        assert.equal(

            b.capitalDevuelto,

            '200.00'

        );


        assert.equal(

            b.capitalPendienteAlCorte,

            '0.00'

        );


        // La devolución no debe duplicarse
        // como recaudo ordinario.

        assert.equal(

            b.recaudado,

            '5.00'

        );


        // La devolución no genera intereses
        // ni ganancias operativas.

        assert.equal(

            b.resultadoOperativo,

            '5.00'

        );

    }

);


// ==========================================
// PRUEBA 6
// CONSISTENCIA FINANCIERA DE CAJA
// ==========================================

test(
    'Caja, devolución y cierre vigente',

    async () => {


        const {

            consolidarConCaja

        } = require('../../utils/dashboardCaja');


        // Utilizar una transacción para aislar
        // los datos adicionales de esta prueba.

        await db.exec('BEGIN');


        try {


            // ==============================
            // PREPARAR MOVIMIENTOS DE CAJA
            // ==============================

            await db.exec(`

                INSERT INTO caja_movimientos VALUES

                    (

                        NULL,

                        1,

                        'base_inicial',

                        '2025-12-01',

                        500

                    ),

                    (

                        NULL,

                        1,

                        'aporte',

                        '2026-01-01',

                        100

                    ),

                    (

                        NULL,

                        1,

                        'retiro',

                        '2026-01-31',

                        20

                    ),

                    (

                        NULL,

                        2,

                        'base_inicial',

                        '2026-01-10',

                        50

                    );


                -- Cierre vigente y cierre reabierto.

                INSERT INTO cierres_dia VALUES

                    (

                        1,

                        '2026-01-31',

                        391,

                        NULL

                    ),

                    (

                        1,

                        '2026-01-31',

                        300,

                        now()

                    );

            `);


            // ==============================
            // CONSULTAR ENERO
            // ==============================

            const filas =

                await consultarBaseDashboard(

                    db,

                    admin,

                    enero

                );


            const a = consolidarConCaja(

                filas,

                enero

            );


            // ==============================
            // VALIDAR CAJA DE LA RUTA NORTE
            // ==============================

            assert.deepEqual(

                a.rutas[0].caja,

                {

                    saldoInicial: '490.00',

                    baseInicial: '0.00',

                    aportes: '100.00',

                    retiros: '20.00',

                    movimientosNetos: '80.00',

                    netoPeriodo: '-99.00',

                    saldoFinal: '391.00',

                    diferenciaCierre: '0.00'

                }

            );


            // ==============================
            // VALIDAR CAJA GENERAL
            // ==============================

            assert.equal(

                a.caja.saldoFinal,

                '441.00'

            );


            // Los aportes y retiros no alteran
            // el resultado operativo.

            assert.equal(

                a.general.resultadoOperativo,

                '11.00'

            );


            // ==============================
            // CONSULTAR FEBRERO
            // ==============================

            const p = {

                desde: '2026-02-01',

                hasta: '2026-02-28'

            };


            const b = consolidarConCaja(

                await consultarBaseDashboard(

                    db,

                    cobrador,

                    p

                ),

                p

            );


            // El saldo final de enero debe
            // convertirse en el inicial de febrero.

            assert.equal(

                b.caja.saldoInicial,

                '391.00'

            );


            // Incorporar devolución y recaudo
            // sin contabilizarlos dos veces.

            assert.equal(

                b.caja.saldoFinal,

                '596.00'

            );


            // La devolución no genera ingresos
            // por intereses.

            assert.equal(

                b.general.resultadoOperativo,

                '5.00'

            );


            // Febrero no tiene cierre vigente.

            assert.equal(

                b.rutas[0].caja.diferenciaCierre,

                null

            );


            // ==============================
            // DETECTAR DESCUADRES DE CAJA
            // ==============================

            filas[0].caja.saldoFinal = '392';


            assert.throws(

                () => consolidarConCaja(

                    filas,

                    enero

                ),

                /Descuadre/

            );


        } finally {


            // Eliminar los cambios temporales
            // realizados durante esta prueba.

            await db.exec('ROLLBACK');

        }

    }

);


// ==========================================
// CONFIGURACIÓN DE PRUEBAS DEL SERVICIO
// ==========================================

const {

    obtenerResumen

} = require('../../services/dashboardResumenService');


// Adaptar PGlite al sistema de transacciones
// utilizado por nuestro backend.

const poolPrueba = {

    connect: async () => ({

        query: db.query.bind(db),

        release() { }

    })

};


// Filtros correspondientes a enero.

const filtrosEnero = {

    periodo: 'personalizado',

    ...enero

};


// ==========================================
// PRUEBA 7
// RESUMEN FINANCIERO DEL ADMINISTRADOR
// ==========================================

test(
    'administrador recibe resultado y comparación',

    async () => {


        const r = await obtenerResumen(

            admin,

            filtrosEnero,

            poolPrueba

        );


        // Resultado operativo actual.

        assert.equal(

            r.actual.general.resultadoOperativo,

            '11.00'

        );


        // Resultado operativo anterior.

        assert.equal(

            r.anterior.general.resultadoOperativo,

            '0.00'

        );


        // Diferencia monetaria.

        assert.equal(

            r.variacion.indicadores
                .resultadoOperativo
                .diferencia,

            '11.00'

        );

    }

);

// ==========================================
// PRUEBA 8
// VISIBILIDAD DEL COBRADOR
// ==========================================

test(
    'cobrador solo recibe indicadores operativos',

    async () => {


        const r = await obtenerResumen(

            cobrador,

            filtrosEnero,

            poolPrueba

        );


        // Únicamente rutas asignadas.

        assert.deepEqual(

            r.actual.rutas.map(

                x => x.rutaId

            ),

            [1]

        );


        // Indicadores autorizados.

        assert.deepEqual(

            r.actual.general,

            {

                recaudado: '25.00',

                gastos: '4.00'

            }

        );


        // Verificar que la respuesta completa
        // no incluye indicadores restringidos.

        assert.doesNotMatch(

            JSON.stringify(r),

            /resultadoOperativo|interesesRecaudados|capitalRecuperado|saldoFinal/

        );

    }

);


// ==========================================
// PRUEBA 9
// AUTORIZACIÓN Y ROLLBACK
// ==========================================

test(
    'rechaza otra ruta y permite consultar después del rollback',

    async () => {


        const q = {

            ...filtrosEnero,

            ruta_id: '2',

            comparar: 'ninguna'

        };


        // El cobrador no tiene acceso
        // a la segunda ruta.

        await assert.rejects(

            obtenerResumen(

                cobrador,

                q,

                poolPrueba

            ),

            {

                status: 404

            }

        );


        // Verificar que después del rollback
        // se puede ejecutar otra consulta.

        const r = await obtenerResumen(

            admin,

            q,

            poolPrueba

        );


        assert.equal(

            r.anterior,

            null

        );


        assert.equal(

            r.variacion,

            null

        );


        assert.equal(

            r.actual.general.recaudado,

            '0.00'

        );

    }

);

// ==========================================
// PRUEBA 10
// VALIDACIÓN DE FILTROS
// ==========================================

test(
    'rechaza filtros inválidos antes de consultar',

    async () => {


        const invalidos = [

            {

                ruta_id: '0'

            },

            {

                rol: 'admin'

            },

            {

                periodo: ['mes']

            },

            {

                desde: enero.desde

            },

            {

                periodo: 'otro'

            }

        ];


        for (const q of invalidos) {

            await assert.rejects(

                obtenerResumen(

                    admin,

                    q,

                    poolPrueba

                ),

                {

                    status: 400

                }

            );

        }

    }

);


// ==========================================
// PRUEBA 11
// ENDPOINT HTTP Y AUTENTICACIÓN
// ==========================================

test(
    'HTTP exige sesión y aplica los permisos de la base',

    async t => {


        const app = require('../../app');

        const pool = require('../../db/pool');

        const jwt = require('jsonwebtoken');


        // Conservar la configuración original.

        const anterior = process.env.JWT_SECRET;


        // Utilizar una clave temporal de prueba.

        process.env.JWT_SECRET =

            require('node:crypto').randomUUID();


        // Restaurar la configuración al finalizar.

        t.after(() => {

            if (anterior === undefined) {

                delete process.env.JWT_SECRET;

            } else {

                process.env.JWT_SECRET = anterior;

            }

        });


        // ==============================
        // SIMULAR CONEXIÓN DE PRUEBA
        // ==============================

        t.mock.method(

            pool,

            'connect',

            poolPrueba.connect

        );


        // Simular la consulta del usuario
        // realizada por verificarToken.

        t.mock.method(

            pool,

            'query',

            async () => ({

                rows: [

                    {

                        ...cobrador,

                        activo: true

                    }

                ]

            })

        );


        // ==============================
        // INICIAR SERVIDOR TEMPORAL
        // ==============================

        const server = app.listen(

            0,

            '127.0.0.1'

        );


        await require('node:events').once(

            server,

            'listening'

        );


        // Cerrar el servidor al finalizar.

        t.after(

            () => new Promise(

                resolve => server.close(resolve)

            )

        );


        // ==============================
        // PREPARAR URL DE CONSULTA
        // ==============================

        const url =

            'http://127.0.0.1:' +

            server.address().port +

            '/api/dashboard/resumen?' +

            new URLSearchParams(filtrosEnero);


        // ==============================
        // SOLICITUD SIN AUTENTICACIÓN
        // ==============================

        assert.equal(

            (await fetch(url)).status,

            401

        );


        // ==============================
        // CREAR TOKEN TEMPORAL
        // ==============================

        const token = jwt.sign(

            {

                id: cobrador.id

            },

            process.env.JWT_SECRET,

            {

                expiresIn: '1m'

            }

        );


        // ==============================
        // SOLICITUD AUTENTICADA
        // ==============================

        const res = await fetch(

            url,

            {

                headers: {

                    Authorization:

                        'Bearer ' + token

                }

            }

        );


        assert.equal(

            res.status,

            200

        );

        // ======================================
        // VERIFICAR ENDPOINT DE EVOLUCIÓN
        // ======================================

        const ev = await fetch(

            url.replace(

                '/resumen?',

                '/evolucion?'

            ),

            {

                headers: {

                    Authorization:

                        'Bearer ' + token

                }

            }

        );


        assert.equal(

            ev.status,

            200

        );


        assert.equal(

            (await ev.json()).actual.length,

            31

        );



        // Verificar protección de caché HTTP.

        assert.match(

            res.headers.get('cache-control'),

            /no-store/

        );


        // Verificar información autorizada.

        assert.deepEqual(

            (await res.json()).actual.general,

            {

                recaudado: '25.00',

                gastos: '4.00'

            }

        );

    }

);

// ==========================================
// PRUEBA 12
// CONSISTENCIA ENTRE DASHBOARD Y CAJA
// ==========================================

test(
    'concilia Dashboard con Caja y mide el SQL',

    async () => {


        const {

            verificar

        } = require('../../../scripts/verificarDashboard');


        // Ejecutar diagnóstico sobre PostgreSQL
        // en memoria.

        const r = await verificar(

            db,

            admin,

            enero

        );


        // El administrador tiene dos rutas.

        assert.equal(

            r.rutas,

            2

        );


        // Todos los indicadores deben coincidir.

        assert.deepEqual(

            r.diferencias,

            []

        );


        // PostgreSQL debe proporcionar
        // información de rendimiento.

        assert.equal(

            typeof r.ejecucionSqlMs,

            'number'

        );

    }

);

// ==========================================
// PRUEBA 13
// DETECTAR DIFERENCIAS EN CIERRES
// ==========================================

test(
    'detecta un cierre distinto e ignora el reabierto',

    async () => {


        const {

            verificar

        } = require('../../../scripts/verificarDashboard');


        await db.exec('BEGIN');


        try {


            // Incorporar un cierre vigente con
            // un saldo deliberadamente diferente.

            // También incorporar un cierre
            // reabierto que debe ignorarse.

            await db.exec(`

                INSERT INTO cierres_dia VALUES

                    (

                        1,

                        '2026-01-31',

                        999,

                        NULL

                    ),

                    (

                        2,

                        '2026-01-31',

                        888,

                        now()

                    );

            `);


            // Ejecutar diagnóstico.

            const r = await verificar(

                db,

                admin,

                enero

            );


            // Únicamente existe un cierre vigente.

            assert.equal(

                r.cierres,

                1

            );


            // Detectar exclusivamente
            // el cierre inconsistente.

            assert.deepEqual(

                r.diferencias,

                [

                    {

                        rutaId: 1,

                        campo: 'cierre'

                    }

                ]

            );


        } finally {


            // Descartar los registros ficticios.

            await db.exec('ROLLBACK');

        }

    }

);

// ==========================================
// PRUEBA 14
// CONSISTENCIA ENTRE EVOLUCIÓN Y RESUMEN
// ==========================================

test(
    'la serie coincide con el resumen en ambos periodos',

    async () => {


        const e = await obtenerEvolucion(

            admin,

            filtrosEnero,

            poolPrueba

        );


        const r = await obtenerResumen(

            admin,

            filtrosEnero,

            poolPrueba

        );


        // ==============================
        // VALIDAR AMBOS PERIODOS
        // ==============================

        for (const periodo of [

            'actual',

            'anterior'

        ]) {


            for (const k of [

                'recaudado',

                'gastos',

                'capitalRecuperado',

                'interesesRecaudados',

                'resultadoOperativo'

            ]) {


                // Sumar todos los días
                // del indicador seleccionado.

                const total = e[periodo].reduce(

                    (s, d) =>

                        s + aCentavos(d[k]),

                    0n

                );


                // Comprobar coincidencia
                // con el resumen financiero.

                assert.equal(

                    aTexto(total),

                    r[periodo].general[k],

                    k

                );

            }

        }


        // Enero debe contener 31 días.

        assert.equal(

            e.actual.length,

            31

        );


        // El primer día se termina de
        // recuperar el capital.

        assert.equal(

            e.actual[0].interesesRecaudados,

            '5.00'

        );


        // El segundo día no tiene operaciones.

        assert.equal(

            e.actual[1].recaudado,

            '0.00'

        );


        // Resultado del último día del mes.

        assert.equal(

            e.actual[30].resultadoOperativo,

            '6.00'

        );

    }

);

// ==========================================
// PRUEBA 15
// PERMISOS Y FILTRO DE RUTA
// ==========================================

test(
    'cobrador y filtro de ruta',

    async () => {


        const q = {

            ...filtrosEnero,

            comparar: 'ninguna',

            ruta_id: '1'

        };


        const e = await obtenerEvolucion(

            cobrador,

            q,

            poolPrueba

        );


        // Comparación desactivada.

        assert.equal(

            e.anterior,

            null

        );


        // El cobrador únicamente recibe
        // indicadores operativos autorizados.

        assert.deepEqual(

            e.actual[0],

            {

                fecha: '2026-01-01',

                recaudado: '15.00',

                gastos: '0.00'

            }

        );


        // Rechazar consulta de otra ruta.

        await assert.rejects(

            obtenerEvolucion(

                cobrador,

                {

                    ...q,

                    ruta_id: '2'

                },

                poolPrueba

            ),

            {

                status: 404

            }

        );

    }

);

// ==========================================
// PRUEBA 16
// CONSOLIDACIÓN DE GASTOS ENTRE RUTAS
// ==========================================

test(
    'los gastos diarios se descuentan una sola vez',

    async () => {


        await db.exec('BEGIN');


        try {


            // Registrar un gasto adicional
            // en la segunda ruta.

            await db.exec(`

                INSERT INTO gastos VALUES

                    (

                        2,

                        3.50,

                        'vigente',

                        '2026-01-31'

                    );

            `);


            const {

                serieDiaria

            } = require('../../models/dashboardEvolucion');


            const dias = await serieDiaria(

                db,

                admin,

                null,

                enero

            );


            // Intereses del día: 10.00
            // Gastos ruta Norte: 4.00
            // Gastos ruta Sur: 3.50
            // Resultado esperado: 2.50

            assert.equal(

                dias[30].resultadoOperativo,

                '2.50'

            );


        } finally {

            await db.exec('ROLLBACK');

        }

    }

);

test(
    'capital por ruta y rendimiento de enero',
    async () => {

        const filas = await consultarCapitalDias(
            db,
            admin,
            enero
        );

        assert.deepEqual(filas, [
            {
                rutaId: 1,
                capitalDias: '3400.00'
            },
            {
                rutaId: 2,
                capitalDias: '0.00'
            }
        ]);

        const rendimiento = calcularRendimiento(
            '11',
            filas[0].capitalDias,
            31
        );

        assert.deepEqual(rendimiento, {
            capitalPromedio: '109.68',
            rendimientoPorcentaje: '10.03'
        });
    }
);


test(
    'pago parcial al cierre de Bogotá y pago superior al capital',
    async () => {

        const filas = await consultarCapitalDias(
            db,
            admin,
            {
                desde: '2025-12-30',
                hasta: '2026-01-01',
                rutaId: 1
            }
        );

        assert.deepEqual(filas, [
            {
                rutaId: 1,
                capitalDias: '110.00'
            }
        ]);
    }
);


test(
    'la devolución deja de contar desde su fecha',
    async () => {

        const filas = await consultarCapitalDias(
            db,
            admin,
            {
                desde: '2026-01-31',
                hasta: '2026-02-02',
                rutaId: 1
            }
        );

        assert.deepEqual(filas, [
            {
                rutaId: 1,
                capitalDias: '200.00'
            }
        ]);
    }
);


test(
    'el cobrador no accede al capital histórico',
    async () => {

        await assert.rejects(
            consultarCapitalDias(
                db,
                cobrador,
                enero
            ),
            /no autorizado/
        );
    }
);

test(
    'enero compara cada ruta con diciembre',
    async () => {

        const { rutas } = await obtenerRendimiento(
            admin,
            {
                ...filtrosEnero,
                comparar: 'anterior'
            },
            poolPrueba
        );

        assert.equal(rutas.length, 2);

        const norte = rutas.find(
            r => r.rutaId === 1
        );

        const sur = rutas.find(
            r => r.rutaId === 2
        );

        assert.equal(
            norte.actual.resultadoOperativo,
            '11.00'
        );

        assert.equal(
            norte.actual.capitalPromedio,
            '109.68'
        );

        assert.equal(
            norte.actual.rendimientoPorcentaje,
            '10.03'
        );

        assert.equal(
            norte.anterior.rendimientoPorcentaje,
            '0.00'
        );

        assert.equal(
            norte.variacion.rendimientoPuntosPorcentuales,
            '10.03'
        );

        assert.equal(
            norte.variacion.indicadores
                .resultadoOperativo.porcentaje,
            null
        );

        assert.equal(
            sur.actual.rendimientoPorcentaje,
            null
        );

        assert.equal(
            sur.variacion.rendimientoPuntosPorcentuales,
            null
        );
    }
);

test(
    'filtra una ruta y permite desactivar la comparación',
    async () => {

        const { rutas } = await obtenerRendimiento(
            admin,
            {
                ...filtrosEnero,
                ruta_id: '1',
                comparar: 'ninguna'
            },
            poolPrueba
        );

        assert.equal(
            rutas.length,
            1
        );

        assert.equal(
            rutas[0].rutaId,
            1
        );

        assert.equal(
            rutas[0].anterior,
            null
        );

        assert.equal(
            rutas[0].variacion,
            null
        );
    }
);

test(
    'una pérdida que pasa a ganancia y menores gastos son favorables',
    () => {

        const v = compararRuta(
            {
                resultadoOperativo: '5',
                gastos: '2',
                rendimientoPorcentaje: '2.50'
            },
            {
                resultadoOperativo: '-1',
                gastos: '8',
                rendimientoPorcentaje: '-0.50'
            },
            {
                actual: {
                    dias: 7
                },
                comparacion: {
                    dias: 7
                }
            }
        );

        assert.equal(
            v.indicadores.resultadoOperativo.estado,
            'paso_a_ganancia'
        );

        assert.equal(
            v.indicadores.resultadoOperativo.impacto,
            'favorable'
        );

        assert.equal(
            v.indicadores.gastos.impacto,
            'favorable'
        );

        assert.equal(
            v.rendimientoPuntosPorcentuales,
            '3.00'
        );
    }
);


test(
    'duraciones distintas conservan los importes sin comparar tasas',
    () => {

        const v = compararRuta(
            {
                resultadoOperativo: '12',
                rendimientoPorcentaje: '6.00'
            },
            {
                resultadoOperativo: '10',
                rendimientoPorcentaje: '5.00'
            },
            {
                actual: {
                    dias: 31
                },
                comparacion: {
                    dias: 28
                }
            }
        );

        assert.equal(
            v.distintaDuracion,
            true
        );

        assert.equal(
            v.indicadores.resultadoOperativo.diferencia,
            '2.00'
        );

        assert.equal(
            v.rendimientoPuntosPorcentuales,
            null
        );
    }
);

test(
    'rendimiento restringido y filtros validados',
    async () => {

        await assert.rejects(
            obtenerRendimiento(
                cobrador,
                filtrosEnero,
                poolPrueba
            ),
            {
                status: 403
            }
        );

        await assert.rejects(
            obtenerRendimiento(
                admin,
                {
                    ruta_id: '0'
                },
                poolPrueba
            ),
            {
                status: 400
            }
        );

        await assert.rejects(
            obtenerRendimiento(
                admin,
                {
                    ...filtrosEnero,
                    ruta_id: '999'
                },
                poolPrueba
            ),
            {
                status: 404
            }
        );
    }
);

test(
    'el servicio clasifica Norte y separa Sur sin operaciones',
    async () => {

        const r = await obtenerRendimiento(
            admin,
            filtrosEnero,
            poolPrueba
        );

        assert.deepEqual(
            r.clasificacion,
            [
                {
                    rutaId: 1,
                    puesto: 1
                }
            ]
        );

        assert.deepEqual(
            r.sinActividad,
            [2]
        );

        assert.deepEqual(
            r.destacados.mayorGanancia,
            {
                valor: '11.00',
                rutaIds: [1]
            }
        );

        assert.equal(
            r.destacados.mejorRendimiento.valor,
            '10.03'
        );

        assert.deepEqual(
            r.requierenAtencion,
            []
        );

        assert.doesNotThrow(
            () => JSON.stringify(r)
        );
    }
);


test(
    'HTTP rendimiento valida permisos, filtros y clasificación',
    async t => {

        const app = require('../../app');

        const pool = require('../../db/pool');

        const jwt = require('jsonwebtoken');


        // Configurar un secreto temporal para las pruebas.

        const secreto = process.env.JWT_SECRET;

        process.env.JWT_SECRET =
            require('node:crypto').randomUUID();


        // Restaurar la configuración original.

        t.after(() => {

            if (secreto === undefined) {

                delete process.env.JWT_SECRET;

            } else {

                process.env.JWT_SECRET = secreto;
            }
        });


        // Utilizar la base de datos temporal.

        t.mock.method(
            pool,
            'connect',
            poolPrueba.connect
        );


        // Simular la consulta de usuarios autenticados.

        t.mock.method(
            pool,
            'query',
            async (_, [id]) => {

                const usuario = [
                    admin,
                    cobrador
                ].find(
                    u => u.id === Number(id)
                );

                return {
                    rows: usuario
                        ? [
                            {
                                ...usuario,
                                activo: true
                            }
                        ]
                        : []
                };
            }
        );


        // Iniciar servidor HTTP temporal.

        const servidor = app.listen(
            0,
            '127.0.0.1'
        );

        await require('node:events').once(
            servidor,
            'listening'
        );


        // Cerrar servidor al finalizar.

        t.after(
            () => new Promise(
                resolve => servidor.close(resolve)
            )
        );


        // Construir URL de consulta.

        const url =
            'http://127.0.0.1:' +
            servidor.address().port +
            '/api/dashboard/rendimiento?' +
            new URLSearchParams(filtrosEnero);


        // Generar solicitudes autenticadas.

        function consultar(usuario, extra = '') {

            const token = jwt.sign(
                {
                    id: usuario.id
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: '1m'
                }
            );

            return fetch(
                url + extra,
                {
                    headers: {
                        Authorization: 'Bearer ' + token
                    }
                }
            );
        }


        // 1. Solicitud sin autenticación.

        assert.equal(
            (await fetch(url)).status,
            401
        );


        // 2. Cobrador sin permisos.

        assert.equal(
            (await consultar(cobrador)).status,
            403
        );


        // 3. Identificador de ruta inválido.

        assert.equal(
            (
                await consultar(
                    admin,
                    '&ruta_id=0'
                )
            ).status,
            400
        );


        // 4. Ruta inexistente.

        assert.equal(
            (
                await consultar(
                    admin,
                    '&ruta_id=999'
                )
            ).status,
            404
        );


        // 5. Consulta válida del administrador.

        const res = await consultar(
            admin,
            '&comparar=anterior'
        );

        assert.equal(
            res.status,
            200
        );


        // 6. Verificar protección de caché.

        assert.match(
            res.headers.get('cache-control'),
            /no-store/
        );


        // 7. Obtener respuesta JSON.

        const datos = await res.json();


        // 8. Comparar respuesta HTTP con el servicio.

        assert.deepEqual(
            datos,
            await obtenerRendimiento(
                admin,
                {
                    ...filtrosEnero,
                    comparar: 'anterior'
                },
                poolPrueba
            )
        );


        // 9. Validar mayor ganancia.

        assert.equal(
            datos.destacados.mayorGanancia.valor,
            '11.00'
        );


        // 10. Validar mejor rendimiento.

        assert.equal(
            datos.destacados.mejorRendimiento.valor,
            '10.03'
        );


        // 11. Consultar una ruta específica
        // sin comparación de períodos.

        const filtrada = await consultar(
            admin,
            '&ruta_id=2&comparar=ninguna'
        );

        assert.equal(
            filtrada.status,
            200
        );

        const sur = await filtrada.json();


        // 12. Verificar aislamiento de la ruta.

        assert.deepEqual(
            sur.rutas.map(r => r.rutaId),
            [2]
        );


        // 13. Verificar comparación desactivada.

        assert.equal(
            sur.rutas[0].variacion,
            null
        );


        // 14. Verificar ruta sin actividad.

        assert.deepEqual(
            sur.sinActividad,
            [2]
        );


        // 15. Verificar clasificación vacía.

        assert.deepEqual(
            sur.clasificacion,
            []
        );
    }
);


test(
    'distribución de enero y filtro de ruta sin actividad',
    async () => {

        const {
            distribucion: d
        } = await obtenerRendimiento(
            admin,
            filtrosEnero,
            poolPrueba
        );


        // Verificar recaudo total.

        assert.equal(
            d.recaudo.total,
            '25.00'
        );


        // Verificar intereses.

        assert.equal(
            d.intereses.total,
            '15.00'
        );


        // Verificar gastos.

        assert.equal(
            d.intereses.gastosTotales,
            '4.00'
        );


        // Verificar resultado operativo.

        assert.equal(
            d.resultadoOperativo,
            '11.00'
        );


        // Verificar rutas con resultado positivo.

        assert.deepEqual(
            d.rutasPositivas.segmentos.map(
                s => s.rutaId
            ),
            [1]
        );


        // Consultar la ruta Sur sin actividad.

        const sur = await obtenerRendimiento(
            admin,
            {
                ...filtrosEnero,
                ruta_id: '2'
            },
            poolPrueba
        );


        assert.deepEqual(
            sur.distribucion.recaudo.segmentos,
            []
        );

        assert.deepEqual(
            sur.distribucion.rutasPositivas.segmentos,
            []
        );
    }
);
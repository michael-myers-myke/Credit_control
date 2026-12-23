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
    aCentavos,
    aTexto
} = require('../../utils/dinero');


// ======================================================
// CONFIGURACIÓN GENERAL
// ======================================================

const db = new PGlite();


const admin = {
    id: 1,
    rol: 'admin'
};


const cobrador = {
    id: 8,
    rol: 'cobrador'
};


const enero = {
    desde: '2026-01-01',
    hasta: '2026-01-31'
};


const endpoints = [
    'resumen',
    'evolucion',
    'rendimiento',
    'cartera'
];


// ======================================================
// CREACIÓN DE BASE DE DATOS TEMPORAL
// ======================================================

before(async () => {

    await db.exec(`

        CREATE TABLE cierres_dia (
            ruta_id int,
            fecha date,
            caja_final numeric,
            reabierto_en timestamptz
        );


        CREATE TABLE rutas (
            id int,
            nombre text,
            cobrador_id int
        );


        CREATE TABLE creditos (
            id int,
            ruta_id int,
            monto numeric,
            fecha_desembolso date,
            estado text,
            tipo_cancelacion text
        );


        CREATE TABLE cuotas (
            id int,
            credito_id int,
            valor numeric
        );


        CREATE TABLE pagos (
            cuota_id int,
            monto numeric,
            fecha_pago timestamptz
        );


        CREATE TABLE caja_movimientos (
            credito_id int,
            ruta_id int,
            tipo text,
            fecha date,
            monto numeric
        );


        CREATE TABLE gastos (
            ruta_id int,
            monto numeric,
            estado text,
            fecha date
        );


        -- ==============================================
        -- RUTAS DE PRUEBA
        -- ==============================================

        INSERT INTO rutas VALUES

            (1, 'Norte', 8),

            (2, 'Sur', 9);


        -- ==============================================
        -- CRÉDITOS DE LA RUTA NORTE
        -- ==============================================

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


        -- ==============================================
        -- CUOTAS INICIALES
        -- ==============================================

        INSERT INTO cuotas VALUES
            (1, 1, 120);


        -- ==============================================
        -- PAGOS DE LA RUTA NORTE
        -- ==============================================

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


        ALTER TABLE pagos
        ADD COLUMN ruta_id int DEFAULT 1;


        -- ==============================================
        -- DEVOLUCIÓN COMPLETA DE CAPITAL
        -- ==============================================

        INSERT INTO caja_movimientos VALUES

            (
                2,
                1,
                'devolucion',
                '2026-02-01',
                200
            );


        -- ==============================================
        -- GASTOS DE LA RUTA NORTE
        -- ==============================================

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


        -- ==============================================
        -- CONFIGURACIÓN DE VENCIMIENTOS
        -- ==============================================

        ALTER TABLE cuotas

        ADD COLUMN fecha_vencimiento date

        DEFAULT '2026-01-20';


        INSERT INTO cuotas VALUES

            (
                2,
                2,
                240,
                '2026-01-28'
            );


        -- ==============================================
        -- CRÉDITO DE LA RUTA SUR
        -- ==============================================

        INSERT INTO creditos VALUES

            (
                4,
                2,
                100,
                '2026-01-02',
                'activo',
                NULL
            );


        INSERT INTO cuotas VALUES

            (
                4,
                4,
                120,
                '2026-01-12'
            );


        -- ==============================================
        -- PAGO PARCIAL DE LA RUTA SUR
        -- ==============================================

        INSERT INTO pagos VALUES

            (
                4,
                30.25,
                '2026-01-10 12:00+00',
                2
            );


        -- ==============================================
        -- GASTOS DE LA RUTA SUR
        -- ==============================================

        INSERT INTO gastos VALUES

            (
                2,
                7.25,
                'vigente',
                '2026-01-11'
            );

    `);
});


// ======================================================
// CERRAR BASE DE DATOS TEMPORAL
// ======================================================

after(() => db.close());


// ======================================================
// CLIENTE HTTP PARA PRUEBAS
// ======================================================

async function cliente(t) {

    const app = require('../../app');

    const pool = require('../../db/pool');

    const jwt = require('jsonwebtoken');


    // Conservar configuración original.

    const anterior = process.env.JWT_SECRET;


    // Generar secreto temporal para las pruebas.

    process.env.JWT_SECRET =
        require('node:crypto').randomUUID();


    // Restaurar configuración al finalizar.

    t.after(() => {

        if (anterior === undefined) {

            delete process.env.JWT_SECRET;

        } else {

            process.env.JWT_SECRET = anterior;
        }
    });


    // Utilizar únicamente la base de datos temporal.

    t.mock.method(

        pool,

        'connect',

        async () => ({

            query: db.query.bind(db),

            release() {}
        })
    );


    // Simular la consulta de usuarios autenticados.

    t.mock.method(

        pool,

        'query',

        async (_, [id]) => {

            const u = [
                admin,
                cobrador
            ].find(
                x => x.id === Number(id)
            );


            return {

                rows: u
                    ? [
                        {
                            ...u,
                            activo: true
                        }
                    ]
                    : []
            };
        }
    );


    // Iniciar servidor HTTP temporal.

    const server = app.listen(
        0,
        '127.0.0.1'
    );


    await require('node:events').once(
        server,
        'listening'
    );


    // Cerrar servidor al finalizar la prueba.

    t.after(

        () => new Promise(
            resolve => server.close(resolve)
        )
    );


    // Función para realizar solicitudes HTTP.

    return async (

        endpoint,

        usuario,

        extra = {},

        status = 200

    ) => {

        const params = new URLSearchParams({

            periodo: 'personalizado',

            ...enero,

            comparar: 'anterior',

            ...extra
        });


        const headers = {};


        // Generar token únicamente cuando
        // se suministre un usuario.

        if (usuario) {

            headers.Authorization =
                'Bearer ' +
                jwt.sign(

                    {
                        id: usuario.id
                    },

                    process.env.JWT_SECRET,

                    {
                        expiresIn: '1m'
                    }
                );
        }


        // Construir la URL del endpoint.

        const url =
            'http://127.0.0.1:' +
            server.address().port +
            '/api/dashboard/' +
            endpoint +
            '?' +
            params;


        const res = await fetch(
            url,
            {
                headers
            }
        );


        // Verificar código HTTP esperado.

        assert.equal(

            res.status,

            status,

            endpoint + ' ' + params
        );


        // Las solicitudes de error finalizan aquí.

        if (status !== 200) {
            return;
        }


        // Verificar protección de información en caché.

        assert.match(

            res.headers.get('cache-control'),

            /no-store/
        );


        return res.json();
    };
}


// ======================================================
// UTILIDAD PARA SUMAR IMPORTES FINANCIEROS
// ======================================================

function suma(filas, campo) {

    return aTexto(

        filas.reduce(

            (s, f) =>
                s + aCentavos(f[campo]),

            0n
        )
    );
}


// ======================================================
// CONCILIACIÓN ENTRE LOS CUATRO ENDPOINTS
// ======================================================

async function conciliar(
    pedir,
    filtros = {}
) {

    // Consultar resumen financiero.

    const s = await pedir(

        'resumen',

        admin,

        filtros
    );


    // Consultar evolución diaria.

    const e = await pedir(

        'evolucion',

        admin,

        filtros
    );


    // Consultar rendimiento financiero.

    const r = await pedir(

        'rendimiento',

        admin,

        filtros
    );


    // Consultar salud de la cartera.

    const c = await pedir(

        'cartera',

        admin,

        filtros
    );


    // ==================================================
    // VALIDAR CONSISTENCIA DE LOS PERÍODOS
    // ==================================================

    for (const respuesta of [e, r, c]) {

        assert.deepEqual(

            respuesta.periodos,

            s.periodos
        );
    }


    // ==================================================
    // VALIDAR PERÍODO ACTUAL Y ANTERIOR
    // ==================================================

    for (const clave of [
        'actual',
        'anterior'
    ]) {

        const g = s[clave].general;

        const rutas = s[clave].rutas;

        const cartera = c[clave];


        // Verificar fecha de corte.

        assert.equal(

            cartera.corte,

            e[clave].at(-1).fecha
        );


        // Verificar capital pendiente general.

        assert.equal(

            cartera.general.capitalPendiente,

            g.capitalPendienteAlCorte
        );


        // ==============================================
        // VALIDAR SUMA GENERAL DE TODAS LAS RUTAS
        // ==============================================

        for (const campo of Object.keys(g)) {

            assert.equal(

                suma(

                    rutas.map(
                        x => x.resumen
                    ),

                    campo
                ),

                g[campo],

                campo
            );
        }


        // ==============================================
        // VALIDAR EVOLUCIÓN DIARIA CONTRA RESUMEN
        // ==============================================

        for (const campo of [

            'recaudado',

            'capitalRecuperado',

            'interesesRecaudados',

            'gastos',

            'resultadoOperativo'

        ]) {

            assert.equal(

                suma(
                    e[clave],
                    campo
                ),

                g[campo],

                campo
            );
        }


        // ==============================================
        // VALIDAR INDICADORES INDIVIDUALES POR RUTA
        // ==============================================

        for (const {

            rutaId,

            resumen

        } of rutas) {

            const saldo = cartera.rutas.find(
                x => x.rutaId === rutaId
            ).resumen;


            // Comparar capital pendiente de la ruta.

            assert.equal(

                saldo.capitalPendiente,

                resumen.capitalPendienteAlCorte
            );


            // Obtener rendimiento de la misma ruta.

            const datos = r.rutas.find(
                x => x.rutaId === rutaId
            )[clave];


            // Comparar indicadores financieros.

            for (const campo of Object.keys(resumen)) {

                assert.equal(

                    datos[campo],

                    resumen[campo]
                );
            }
        }
    }


    // ==================================================
    // VALIDAR DISTRIBUCIÓN FINANCIERA
    // ==================================================

    const d = r.distribucion;


    // Recaudo total.

    assert.equal(

        d.recaudo.total,

        s.actual.general.recaudado
    );


    // Intereses recaudados.

    assert.equal(

        d.intereses.total,

        s.actual.general.interesesRecaudados
    );


    // Resultado operativo.

    assert.equal(

        d.resultadoOperativo,

        s.actual.general.resultadoOperativo
    );


    // La suma de los resultados positivos menos
    // las pérdidas debe coincidir con el resultado
    // operativo consolidado.

    assert.equal(

        aTexto(

            aCentavos(d.rutasPositivas.total) -

            aCentavos(d.perdidasRutas)
        ),

        d.resultadoOperativo
    );


    return s.actual.general;
}


// ======================================================
// PRUEBA 1
// CONCILIACIÓN GENERAL Y POR RUTA
// ======================================================

test(

    'D6.6 concilia los cuatro endpoints y dos cortes por ruta',

    async t => {

        const pedir = await cliente(t);


        // Conciliación de todas las rutas.

        const g = await conciliar(pedir);


        // Verificar capital pendiente consolidado.

        assert.equal(

            g.capitalPendienteAlCorte,

            '269.75'
        );


        // Verificar resultado operativo consolidado.

        assert.equal(

            g.resultadoOperativo,

            '3.75'
        );


        // Verificar recaudo total.

        assert.equal(

            g.recaudado,

            '55.25'
        );


        // Ejecutar conciliación individual
        // para cada ruta.

        for (const ruta_id of [
            '1',
            '2'
        ]) {

            await conciliar(

                pedir,

                {
                    ruta_id
                }
            );
        }
    }
);


// ======================================================
// PRUEBA 2
// DEVOLUCIÓN COMPLETA Y PAGO FINAL
// ======================================================

test(

    'D6.6 concilia después de la devolución y el pago final',

    async t => {

        const g = await conciliar(

            await cliente(t),

            {
                desde: '2026-02-01',
                hasta: '2026-02-01'
            }
        );


        // Capital pendiente después de la devolución.

        assert.equal(

            g.capitalPendienteAlCorte,

            '69.75'
        );


        // Capital devuelto.

        assert.equal(

            g.capitalDevuelto,

            '200.00'
        );


        // Resultado operativo del día.

        assert.equal(

            g.resultadoOperativo,

            '5.00'
        );
    }
);


// ======================================================
// PRUEBA 3
// AUTENTICACIÓN, PERMISOS Y AISLAMIENTO DE RUTAS
// ======================================================

test(

    'D6.6 valida permisos, filtros y aislamiento del cobrador',

    async t => {

        const pedir = await cliente(t);


        for (const endpoint of endpoints) {

            // ==========================================
            // SOLICITUD SIN AUTENTICACIÓN
            // ==========================================

            await pedir(

                endpoint,

                null,

                {},

                401
            );


            // ==========================================
            // FILTRO DE RUTA INVÁLIDO
            // ==========================================

            await pedir(

                endpoint,

                admin,

                {
                    ruta_id: '0'
                },

                400
            );


            // ==========================================
            // RENDIMIENTO EXCLUSIVO PARA ADMINISTRADORES
            // ==========================================

            if (endpoint === 'rendimiento') {

                await pedir(

                    endpoint,

                    cobrador,

                    {},

                    403
                );

                continue;
            }


            // ==========================================
            // COBRADOR CONSULTANDO UNA RUTA AJENA
            // ==========================================

            await pedir(

                endpoint,

                cobrador,

                {
                    ruta_id: '2'
                },

                404
            );


            // ==========================================
            // CONSULTA AUTORIZADA DEL COBRADOR
            // ==========================================

            const r = await pedir(

                endpoint,

                cobrador
            );


            // Verificar que los indicadores restringidos
            // no estén presentes en la respuesta.

            assert.doesNotMatch(

                JSON.stringify(r),

                /"(capitalPendiente|resultadoOperativo|interesesRecaudados|capitalRecuperado|caja)"/
            );


            // ==========================================
            // VALIDAR AISLAMIENTO EN AMBOS PERÍODOS
            // ==========================================

            for (const clave of [

                'actual',

                'anterior'

            ]) {

                if (endpoint === 'evolucion') {

                    // El cobrador únicamente debe recibir
                    // el recaudo de su ruta asignada.

                    assert.equal(

                        suma(
                            r[clave],
                            'recaudado'
                        ),

                        clave === 'actual'
                            ? '25.00'
                            : '90.00'
                    );

                } else {

                    // Solo debe aparecer la ruta Norte.

                    assert.deepEqual(

                        r[clave].rutas.map(
                            x => x.rutaId
                        ),

                        [1]
                    );
                }
            }
        }
    }
);
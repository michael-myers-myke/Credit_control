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
    consultarCarteraAlCorte
} = require('../../models/dashboardCarteraModel');

const {
    consolidarCartera
} = require('../../utils/dashboardCarteraResumen');


const db = new PGlite();


const admin = {
    id: 1,
    rol: 'admin'
};


const cobrador = {
    id: 8,
    rol: 'cobrador'
};


before(async () => {

    await db.exec(`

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
            valor numeric,
            fecha_vencimiento date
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


        INSERT INTO rutas VALUES
            (1, 'Norte', 8),
            (2, 'Sur', 9),
            (3, 'Vacía', 9);


        INSERT INTO creditos VALUES

            (
                1,
                1,
                100,
                '2026-01-01',
                'pagado',
                NULL
            ),

            (
                2,
                2,
                200,
                '2026-01-15',
                'cancelado',
                'devolucion_completa'
            ),

            (
                3,
                2,
                300,
                '2026-01-01',
                'cancelado',
                'error_registro'
            );


        INSERT INTO cuotas VALUES

            (1, 1, 120, '2026-01-10'),

            (2, 2, 240, '2026-01-18'),

            (3, 3, 360, '2026-01-05');


        INSERT INTO pagos VALUES

            (
                1,
                20,
                '2026-01-12 15:00+00'
            ),

            (
                1,
                30,
                '2026-01-20 04:59:59+00'
            ),

            (
                1,
                70,
                '2026-01-20 05:00+00'
            );


        INSERT INTO caja_movimientos VALUES

            (
                2,
                2,
                'devolucion',
                '2026-01-21',
                200
            );

    `);
});


after(() => db.close());


/**
 * Consulta y consolida la cartera temporal.
 */
async function leer(
    corte,
    rutaId = null,
    usuario = admin
) {

    const filas = await consultarCarteraAlCorte(
        db,
        usuario,
        {
            corte,
            rutaId
        }
    );

    return consolidarCartera(
        filas,
        corte
    );
}


test(
    'antes del desembolso conserva rutas vacías y excluye errores',
    async () => {

        const r = await leer(
            '2026-01-10'
        );


        assert.equal(
            r.rutas.length,
            3
        );

        assert.equal(
            r.general.creditosActivos,
            1
        );

        assert.equal(
            r.general.creditosAlDia,
            1
        );

        assert.equal(
            r.general.capitalPendiente,
            '100.00'
        );
    }
);


test(
    'reconstruye la mora de un crédito pagado posteriormente',
    async () => {

        const g = (
            await leer(
                '2026-01-15',
                1
            )
        ).general;


        assert.equal(
            g.montoVencido,
            '100.00'
        );

        assert.equal(
            g.capitalPendiente,
            '80.00'
        );

        assert.equal(
            g.rangos['1_7'],
            1
        );
    }
);


test(
    'separa pagos a ambos lados de medianoche en Colombia',
    async () => {

        const anterior = await leer(
            '2026-01-19',
            1
        );

        const siguiente = await leer(
            '2026-01-20',
            1
        );


        assert.equal(
            anterior.general.montoVencido,
            '70.00'
        );

        assert.equal(
            siguiente.general.creditosActivos,
            0
        );
    }
);


test(
    'la devolución surte efecto el día del movimiento',
    async () => {

        const anterior = await leer(
            '2026-01-20',
            2
        );

        const devolucion = await leer(
            '2026-01-21',
            2
        );


        assert.equal(
            anterior.general.montoVencido,
            '240.00'
        );

        assert.equal(
            devolucion.general.creditosActivos,
            0
        );
    }
);


test(
    'el cobrador solo consulta rutas asignadas',
    async () => {

        const r = await leer(
            '2026-01-19',
            null,
            cobrador
        );


        assert.deepEqual(
            r.rutas.map(f => f.rutaId),
            [1]
        );


        await assert.rejects(
            leer(
                '2026-01-19',
                2,
                cobrador
            ),
            {
                status: 404
            }
        );


        await assert.rejects(
            leer(
                '2026-01-19',
                999
            ),
            {
                status: 404
            }
        );
    }
);


test(
    'rechaza cortes, filtros y roles inválidos',
    async () => {

        await assert.rejects(
            leer('2026-02-30'),
            {
                status: 400
            }
        );


        await assert.rejects(
            leer('2999-01-01'),
            {
                status: 400
            }
        );


        await assert.rejects(
            leer(
                '2026-01-19',
                0
            ),
            {
                status: 400
            }
        );


        await assert.rejects(
            leer(
                '2026-01-19',
                null,
                {
                    id: 1,
                    rol: 'otro'
                }
            ),
            {
                status: 403
            }
        );
    }
);


test(
    'una devolución sin soporte genera error',
    async () => {

        await db.exec('BEGIN');

        try {

            await db.exec(`
                DELETE FROM caja_movimientos
                WHERE credito_id = 2
            `);


            await assert.rejects(
                leer(
                    '2026-01-21',
                    2
                ),
                /inconsistente/
            );

        } finally {

            await db.exec('ROLLBACK');
        }
    }
);

const {
    compararCartera
} = require('../../utils/dashboardCarteraComparacion');


async function corteD64(
    corte,
    rutaId = null
) {

    const filas = await consultarCarteraAlCorte(
        db,
        admin,
        {
            corte,
            rutaId
        }
    );

    return {
        corte,
        filas
    };
}


test(
    'distingue una devolución de un pago completo',
    async () => {

        const r = compararCartera(

            await corteD64('2026-01-21'),

            await corteD64('2026-01-19')
        );


        const g = r.variacion.general;


        assert.equal(
            g.creditosEnMora,
            -2
        );

        assert.equal(
            g.montoVencido,
            '-310.00'
        );

        assert.equal(
            g.morosidadMontoPP,
            null
        );

        assert.equal(
            g.cambios.pagadosDesdeMora,
            1
        );

        assert.equal(
            g.cambios.salieronSinPagoConfirmado,
            1
        );


        const sur = r.variacion.rutas.find(
            x => x.rutaId === 2
        );


        assert.equal(
            sur.cambios.pagadosDesdeMora,
            0
        );
    }
);


test(
    'distingue mora nueva en la cartera y mora de un crédito existente',
    async () => {

        const r = compararCartera(

            await corteD64('2026-01-19'),

            await corteD64('2026-01-10')
        );


        assert.equal(
            r.variacion.general.cambios.entraronEnMora,
            1
        );

        assert.equal(
            r.variacion.general.cambios.nuevosEnMora,
            1
        );

        assert.equal(
            r.variacion.general.morosidadCreditosPP,
            '100.00'
        );
    }
);


test(
    'un abono parcial reduce la deuda sin sacar el crédito de mora',
    async () => {

        const r = compararCartera(

            await corteD64(
                '2026-01-19',
                1
            ),

            await corteD64(
                '2026-01-15',
                1
            )
        );


        assert.equal(
            r.variacion.general.cambios.siguenEnMora,
            1
        );

        assert.equal(
            r.variacion.general.montoVencido,
            '-30.00'
        );
    }
);


test(
    'ponerse al día con cuotas futuras no equivale a pagar todo',
    async () => {

        await db.exec('BEGIN');

        try {

            await db.exec(`
                INSERT INTO cuotas
                VALUES (
                    4,
                    1,
                    10,
                    '2026-02-10'
                )
            `);


            const r = compararCartera(

                await corteD64(
                    '2026-01-20',
                    1
                ),

                await corteD64(
                    '2026-01-19',
                    1
                )
            );


            assert.equal(
                r.variacion.general.cambios.puestosAlDia,
                1
            );

            assert.equal(
                r.variacion.general.cambios.pagadosDesdeMora,
                0
            );

            assert.equal(
                r.variacion.general.morosidadCreditosPP,
                '-100.00'
            );

        } finally {

            await db.exec('ROLLBACK');
        }
    }
);


test(
    'permite omitir la comparación y rechaza cortes incompatibles',
    async () => {

        const a = await corteD64(
            '2026-01-20'
        );

        const b = await corteD64(
            '2026-01-19',
            1
        );


        assert.equal(
            compararCartera(a).variacion,
            null
        );


        assert.throws(
            () => compararCartera(a, b),
            /mismas rutas/
        );


        assert.throws(
            () => compararCartera(b, a),
            /Orden de cortes/
        );
    }
);

const {
    obtenerCartera
} = require('../../services/dashboardCarteraService');


const poolCartera = {

    connect: async () => ({

        query: db.query.bind(db),

        release() {}
    })
};


const filtrosCartera = {

    periodo: 'personalizado',

    desde: '2026-01-20',

    hasta: '2026-01-21',

    comparar: 'anterior'
};

test(
    'cartera compara los últimos días de ambos períodos',

    async () => {

        const r = await obtenerCartera(
            admin,
            filtrosCartera,
            poolCartera
        );


        assert.equal(
            r.actual.corte,
            '2026-01-21'
        );


        assert.equal(
            r.anterior.corte,
            '2026-01-19'
        );


        assert.equal(
            r.anterior.general.capitalPendiente,
            '250.00'
        );


        assert.equal(
            r.variacion.general.montoVencido,
            '-310.00'
        );


        assert.equal(
            r.variacion.general.cambios.pagadosDesdeMora,
            1
        );


        assert.equal(
            r.variacion.general.cambios.salieronSinPagoConfirmado,
            1
        );
    }
);

test(
    'cartera sin comparación mantiene una ruta vacía',

    async () => {

        const r = await obtenerCartera(

            admin,

            {
                ...filtrosCartera,
                comparar: 'ninguna',
                ruta_id: '3'
            },

            poolCartera
        );


        assert.equal(
            r.anterior,
            null
        );


        assert.equal(
            r.variacion,
            null
        );


        assert.deepEqual(
            r.actual.rutas.map(
                x => x.rutaId
            ),
            [3]
        );


        assert.equal(
            r.actual.general.morosidadPorMonto,
            null
        );
    }
);

test(
    'HTTP cartera protege rutas e importes en ambos cortes',

    async t => {

        const app = require('../../app');

        const pool = require('../../db/pool');

        const jwt = require('jsonwebtoken');


        const anterior = process.env.JWT_SECRET;


        process.env.JWT_SECRET =
            require('node:crypto').randomUUID();


        t.after(() => {

            if (anterior === undefined) {

                delete process.env.JWT_SECRET;

            } else {

                process.env.JWT_SECRET = anterior;
            }
        });


        // Utilizar la base de datos temporal.

        t.mock.method(
            pool,
            'connect',
            poolCartera.connect
        );


        // Simular usuarios autenticados.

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


        t.after(
            () => new Promise(
                resolve => server.close(resolve)
            )
        );


        const url =
            'http://127.0.0.1:' +
            server.address().port +
            '/api/dashboard/cartera?' +
            new URLSearchParams(filtrosCartera);


        function pedir(u, extra = '') {

            const token = jwt.sign(

                {
                    id: u.id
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


        // Solicitud sin autenticación.

        assert.equal(
            (await fetch(url)).status,
            401
        );


        // Cobrador consultando una ruta ajena.

        assert.equal(
            (
                await pedir(
                    cobrador,
                    '&ruta_id=2'
                )
            ).status,
            404
        );


        // Identificador inválido.

        assert.equal(
            (
                await pedir(
                    admin,
                    '&ruta_id=0'
                )
            ).status,
            400
        );


        // Parámetros repetidos.

        assert.equal(
            (
                await pedir(
                    admin,
                    '&ruta_id=1&ruta_id=2'
                )
            ).status,
            400
        );


        // Solicitud del administrador.

        const res = await pedir(admin);


        assert.equal(
            res.status,
            200
        );


        assert.match(
            res.headers.get('cache-control'),
            /no-store/
        );


        assert.deepEqual(

            await res.json(),

            await obtenerCartera(
                admin,
                filtrosCartera,
                poolCartera
            )
        );


        // Solicitud del cobrador.

        const limitada = await pedir(cobrador);


        assert.equal(
            limitada.status,
            200
        );


        const r = await limitada.json();


        // Verificar aislamiento en ambos cortes
        // y también en las variaciones.

        for (const bloque of [
            r.actual,
            r.anterior,
            r.variacion
        ]) {

            assert.deepEqual(
                bloque.rutas.map(
                    x => x.rutaId
                ),
                [1]
            );
        }


        assert.equal(
            r.anterior.general.montoVencido,
            '70.00'
        );


        assert.equal(
            r.variacion.general.cambios.salieronSinPagoConfirmado,
            0
        );


        // Comprobar que la respuesta no exponga
        // indicadores financieros restringidos.

        assert.doesNotMatch(
            JSON.stringify(r),
            /"(capitalPendiente|saldoPendiente|morosidadPorMonto|morosidadMontoPP|creditoId|cuotaId)"/
        );
    }
);
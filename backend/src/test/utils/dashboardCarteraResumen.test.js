const test = require('node:test');

const assert = require('node:assert/strict');

const {
    consolidarCartera
} = require('../../utils/dashboardCarteraResumen');


const corte = '2026-02-01';


const ruta = (
    rutaId,
    ...creditos
) => ({

    rutaId,

    nombre: 'Ruta ' + rutaId,

    creditos
});


const cuota = (
    cuotaId,
    fechaVencimiento,
    valor,
    pagadoAlCorte = '0'
) => ({

    cuotaId,

    fechaVencimiento,

    valor,

    pagadoAlCorte
});


const credito = (
    creditoId,
    rutaId,
    capital,
    ...cuotas
) => ({

    creditoId,

    rutaId,

    capital,

    cuotas
});


test(
    'usa los totales globales y distingue las dos tasas',
    () => {

        const norte = ruta(
            1,
            credito(
                1,
                1,
                '80',
                cuota(
                    1,
                    '2026-01-25',
                    '100'
                )
            )
        );


        const sur = ruta(
            2,

            ...[2, 3, 4].map(id =>
                credito(
                    id,
                    2,
                    '250',
                    cuota(
                        id,
                        corte,
                        '300'
                    )
                )
            )
        );


        const {
            general: g,
            rutas
        } = consolidarCartera(
            [norte, sur],
            corte
        );


        assert.equal(
            rutas[0].resumen.morosidadPorCreditos,
            '100.00'
        );

        assert.equal(
            rutas[1].resumen.morosidadPorCreditos,
            '0.00'
        );

        assert.equal(
            g.creditosActivos,
            4
        );

        assert.equal(
            g.creditosAlDia,
            3
        );

        assert.equal(
            g.capitalPendiente,
            '830.00'
        );

        assert.equal(
            g.saldoPendiente,
            '1000.00'
        );

        assert.equal(
            g.morosidadPorCreditos,
            '25.00'
        );

        assert.equal(
            g.morosidadPorMonto,
            '10.00'
        );

        assert.doesNotThrow(
            () => JSON.stringify(g)
        );
    }
);


test(
    'dos cuotas vencidas cuentan como un crédito en el rango más antiguo',
    () => {

        const c = credito(
            1,
            1,
            '100',

            cuota(
                1,
                '2026-01-31',
                '60',
                '10.25'
            ),

            cuota(
                2,
                '2026-01-01',
                '60',
                '30'
            )
        );


        const g = consolidarCartera(
            [ruta(1, c)],
            corte
        ).general;


        assert.equal(
            g.creditosEnMora,
            1
        );

        assert.equal(
            g.cuotasEnMora,
            2
        );

        assert.equal(
            g.montoVencido,
            '79.75'
        );

        assert.equal(
            g.rangos.mas_30,
            1
        );

        assert.equal(
            g.rangos['1_7'],
            0
        );
    }
);


test(
    'sin créditos activos conserva las rutas y devuelve tasas nulas',
    () => {

        const pagado = credito(
            1,
            1,
            '50',

            cuota(
                1,
                corte,
                '60',
                '60'
            )
        );


        const r = consolidarCartera(
            [
                ruta(1, pagado),
                ruta(2)
            ],
            corte
        );


        assert.equal(
            r.rutas.length,
            2
        );

        assert.equal(
            r.general.creditosActivos,
            0
        );

        assert.equal(
            r.general.morosidadPorCreditos,
            null
        );

        assert.equal(
            r.general.morosidadPorMonto,
            null
        );

        assert.deepEqual(
            r.general,
            consolidarCartera([], corte).general
        );
    }
);


test(
    'el saldo contractual puede estar vencido con capital recuperado',
    () => {

        const c = credito(
            1,
            1,
            '100',

            cuota(
                1,
                '2026-01-20',
                '120',
                '100'
            )
        );


        const g = consolidarCartera(
            [ruta(1, c)],
            corte
        ).general;


        assert.equal(
            g.capitalPendiente,
            '0.00'
        );

        assert.equal(
            g.montoVencido,
            '20.00'
        );

        assert.equal(
            g.morosidadPorMonto,
            '100.00'
        );
    }
);


test(
    'redondea dos tercios a 66.67 por ciento',
    () => {

        const c = credito(
            1,
            1,
            '2',

            cuota(
                1,
                '2026-01-20',
                '2'
            ),

            cuota(
                2,
                corte,
                '1'
            )
        );


        const g = consolidarCartera(
            [ruta(1, c)],
            corte
        ).general;


        assert.equal(
            g.morosidadPorMonto,
            '66.67'
        );
    }
);


test(
    'rechaza duplicados, rutas cruzadas y fechas inválidas',
    () => {

        const c = credito(
            1,
            1,
            '10',

            cuota(
                1,
                corte,
                '12'
            )
        );


        assert.throws(
            () => consolidarCartera(
                [
                    ruta(1),
                    ruta(1)
                ],
                corte
            ),
            /repetido/
        );


        assert.throws(
            () => consolidarCartera(
                [ruta(1, c, c)],
                corte
            ),
            /repetido/
        );


        assert.throws(
            () => consolidarCartera(
                [ruta(2, c)],
                corte
            ),
            /otra ruta/
        );


        assert.throws(
            () => consolidarCartera(
                [],
                '2026-02-30'
            ),
            /Corte/
        );
    }
);
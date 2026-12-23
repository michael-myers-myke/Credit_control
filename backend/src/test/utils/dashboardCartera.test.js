const test = require('node:test');

const assert = require('node:assert/strict');

const {
    evaluarCredito
} = require('../../utils/dashboardCartera');


function cuota(
    cuotaId,
    fechaVencimiento,
    pagadoAlCorte = '0'
) {

    return {
        cuotaId,
        fechaVencimiento,
        valor: '60',
        pagadoAlCorte
    };
}


function evaluar(
    cuotas,
    capital = '100'
) {

    return evaluarCredito(
        {
            capital,
            cuotas
        },
        '2026-02-01'
    );
}


test(
    'la cuota que vence al corte todavía está al día',
    () => {

        const r = evaluar([
            cuota(1, '2026-02-01'),
            cuota(2, '2026-03-01')
        ]);

        assert.equal(
            r.estado,
            'al_dia'
        );

        assert.equal(
            r.montoVencido,
            '0.00'
        );
    }
);


test(
    'suma saldos vencidos y toma la cuota pendiente más antigua',
    () => {

        const resultado = evaluar(
            [
                cuota(
                    3,
                    '2026-01-31',
                    '20.50'
                ),

                cuota(
                    1,
                    '2025-12-01',
                    '60'
                ),

                cuota(
                    2,
                    '2026-01-20',
                    '15'
                ),

                cuota(
                    4,
                    '2026-02-15'
                )
            ],
            '200'
        );

        assert.deepEqual(resultado, {

            estado: 'mora',

            capitalPendiente: '104.50',

            saldoPendiente: '144.50',

            montoVencido: '84.50',

            cuotasEnMora: 2,

            diasMora: 12,

            rango: '8_15'
        });
    }
);


test(
    'puede quedar mora aunque se recuperó el capital',
    () => {

        const r = evaluar([
            cuota(
                1,
                '2026-01-01',
                '60'
            ),

            cuota(
                2,
                '2026-01-30',
                '40'
            )
        ]);

        assert.equal(
            r.capitalPendiente,
            '0.00'
        );

        assert.equal(
            r.montoVencido,
            '20.00'
        );

        assert.equal(
            r.estado,
            'mora'
        );
    }
);


test(
    'un crédito pagado queda fuera de los rangos activos',
    () => {

        const r = evaluar(
            [
                cuota(
                    1,
                    '2026-01-01',
                    '60'
                )
            ],
            '50'
        );

        assert.equal(
            r.estado,
            'pagado'
        );

        assert.equal(
            r.rango,
            null
        );
    }
);


test(
    'límites de antigüedad en días calendario',
    () => {

        const casos = [
            [31, '1_7'],
            [25, '1_7'],
            [24, '8_15'],
            [17, '8_15'],
            [16, '16_30'],
            [2, '16_30'],
            [1, 'mas_30']
        ];

        for (const [dia, rango] of casos) {

            const fecha =
                '2026-01-' +
                String(dia).padStart(2, '0');

            const resultado = evaluar(
                [
                    cuota(1, fecha)
                ],
                '50'
            );

            assert.equal(
                resultado.rango,
                rango
            );
        }
    }
);


test(
    'rechaza cuotas duplicadas, fechas imposibles y sobrepagos',
    () => {

        const q = cuota(
            1,
            '2026-01-01'
        );


        assert.throws(
            () => evaluar([q, q]),
            /repetida/
        );


        assert.throws(
            () => evaluar([
                cuota(
                    1,
                    '2026-02-30'
                )
            ]),
            /Vencimiento/
        );


        assert.throws(
            () => evaluar([
                cuota(
                    1,
                    '2026-01-01',
                    '61'
                )
            ]),
            /Importes/
        );
    }
);
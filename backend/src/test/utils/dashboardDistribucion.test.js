const test = require('node:test');

const assert = require('node:assert/strict');

const {
    distribuirFinanzas
} = require('../../utils/dashboardDistribucion');


function ruta(
    id,
    capital,
    intereses,
    gastos
) {

    return {

        rutaId: id,

        nombre: 'Ruta ' + id,

        actual: {

            capitalRecuperado: String(capital),

            interesesRecaudados: String(intereses),

            gastos: String(gastos),

            recaudado: String(
                capital + intereses
            ),

            resultadoOperativo: String(
                intereses - gastos
            )
        }
    };
}


test(
    'separa capital, intereses y gastos',
    () => {

        const d = distribuirFinanzas([
            ruta(1, 800, 200, 35)
        ]);

        assert.equal(
            d.recaudo.total,
            '1000.00'
        );

        assert.deepEqual(
            d.recaudo.segmentos.map(
                s => s.porcentaje
            ),
            ['80.00', '20.00']
        );

        assert.deepEqual(
            d.intereses.segmentos.map(
                s => s.porcentaje
            ),
            ['17.50', '82.50']
        );

        assert.equal(
            d.resultadoOperativo,
            '165.00'
        );
    }
);


test(
    'las pérdidas reducen el resultado y quedan fuera del reparto positivo',
    () => {

        const d = distribuirFinanzas([
            ruta(1, 0, 20, 0),
            ruta(2, 0, 0, 30)
        ]);

        assert.equal(
            d.rutasPositivas.total,
            '20.00'
        );

        assert.equal(
            d.rutasPositivas.segmentos[0].porcentaje,
            '100.00'
        );

        assert.equal(
            d.perdidasRutas,
            '30.00'
        );

        assert.equal(
            d.resultadoOperativo,
            '-10.00'
        );

        assert.equal(
            d.intereses.gastosSinCubrir,
            '10.00'
        );

        assert.equal(
            d.intereses.segmentos[0].monto,
            '20.00'
        );
    }
);


test(
    'sin intereses conserva los gastos',
    () => {

        const d = distribuirFinanzas([
            ruta(1, 100, 0, 7)
        ]);

        assert.deepEqual(
            d.intereses.segmentos,
            []
        );

        assert.equal(
            d.intereses.gastosSinCubrir,
            '7.00'
        );

        assert.deepEqual(
            d.rutasPositivas.segmentos,
            []
        );
    }
);


test(
    'sin rutas no se generan porcentajes',
    () => {

        const d = distribuirFinanzas([]);

        assert.deepEqual(
            d.recaudo.segmentos,
            []
        );

        assert.equal(
            d.resultadoOperativo,
            '0.00'
        );
    }
);


test(
    'tres partes iguales suman 100 y desempatan por ID',
    () => {

        const d = distribuirFinanzas(
            [3, 1, 2].map(
                id => ruta(id, 0, 1, 0)
            )
        );

        assert.deepEqual(
            d.rutasPositivas.segmentos.map(
                s => [
                    s.rutaId,
                    s.porcentaje
                ]
            ),
            [
                [1, '33.34'],
                [2, '33.33'],
                [3, '33.33']
            ]
        );
    }
);


test(
    'detecta un recaudo inconsistente',
    () => {

        const r = ruta(
            1,
            10,
            2,
            0
        );

        r.actual.recaudado = '13';

        assert.throws(
            () => distribuirFinanzas([r]),
            /inconsistente/
        );
    }
);
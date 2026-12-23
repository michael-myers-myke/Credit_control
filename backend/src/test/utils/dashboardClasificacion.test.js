const test = require('node:test');

const assert = require('node:assert/strict');

const {
    clasificarRutas
} = require('../../utils/dashboardClasificacion');

const {
    compararResumen
} = require('../../utils/dashboardVariaciones');


function ruta(
    rutaId,
    resultado,
    tasa,
    previo,
    dias = 7
) {

    const actual = {
        resultadoOperativo: resultado,
        rendimientoPorcentaje: tasa,
        recaudado: '100',
        gastos: '10',
        desembolsado: '0',
        capitalDevuelto: '0'
    };

    const variacion = previo == null
        ? null
        : compararResumen(
            actual,
            {
                resultadoOperativo: previo,
                gastos: '15'
            },
            {
                actual: {
                    dias: 7
                },
                comparacion: {
                    dias
                }
            }
        );

    return {
        rutaId,
        actual,
        variacion
    };
}


test(
    'empates 1, 1, 3 y rendimiento independiente del importe',
    () => {

        const filas = [
            ruta(3, '5', '8'),
            ruta(2, '20', null),
            ruta(1, '20', '4')
        ];

        const r = clasificarRutas(filas);

        assert.deepEqual(r.clasificacion, [
            {
                rutaId: 1,
                puesto: 1
            },
            {
                rutaId: 2,
                puesto: 1
            },
            {
                rutaId: 3,
                puesto: 3
            }
        ]);

        assert.deepEqual(
            r.destacados.mayorGanancia.rutaIds,
            [1, 2]
        );

        assert.deepEqual(
            r.destacados.mejorRendimiento.rutaIds,
            [3]
        );

        assert.equal(
            r.destacados.mayorCrecimiento,
            null
        );

        assert.equal(
            filas[0].rutaId,
            3
        );
    }
);


test(
    'recuperación y ahorro en pesos',
    () => {

        const {
            destacados: d
        } = clasificarRutas([
            ruta(1, '4', '2', '-6')
        ]);

        assert.deepEqual(
            d.mejorRecuperacion,
            {
                valor: '10.00',
                rutaIds: [1]
            }
        );

        assert.equal(
            d.mayorCrecimiento.valor,
            '10.00'
        );

        assert.equal(
            d.mayorReduccionGastos.valor,
            '5.00'
        );
    }
);


test(
    'una pérdida menor sigue en atención',
    () => {

        const r = clasificarRutas([
            ruta(2, '-3', '-1', '-8')
        ]);

        assert.deepEqual(
            r.requierenAtencion,
            [2]
        );

        assert.equal(
            r.destacados.mayorGanancia,
            null
        );

        assert.equal(
            r.destacados.mejorRendimiento,
            null
        );

        assert.equal(
            r.destacados.mayorCrecimiento,
            null
        );

        assert.equal(
            r.destacados.mejorRecuperacion,
            null
        );
    }
);


test(
    'duración desigual excluye destacados comparativos',
    () => {

        const d = clasificarRutas([
            ruta(1, '4', '2', '-6', 8)
        ]).destacados;

        assert.equal(
            d.mayorGanancia.valor,
            '4.00'
        );

        assert.equal(
            d.mayorCrecimiento,
            null
        );

        assert.equal(
            d.mejorRecuperacion,
            null
        );

        assert.equal(
            d.mayorReduccionGastos,
            null
        );
    }
);


test(
    'sin operaciones no se premia un ahorro aparente',
    () => {

        const fila = ruta(
            4,
            '0',
            null,
            '-5'
        );

        Object.assign(fila.actual, {
            recaudado: '0',
            gastos: '0'
        });

        const r = clasificarRutas([fila]);

        assert.deepEqual(
            r.sinActividad,
            [4]
        );

        assert.deepEqual(
            r.clasificacion,
            []
        );

        assert.equal(
            r.destacados.mayorReduccionGastos,
            null
        );
    }
);


test(
    'sin rutas y sin destacados',
    () => {

        const r = clasificarRutas([]);

        assert.ok(
            Object.values(r.destacados)
                .every(d => d === null)
        );

        assert.deepEqual(
            r.requierenAtencion,
            []
        );
    }
);
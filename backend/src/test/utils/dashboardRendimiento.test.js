const test = require('node:test');

const assert = require('node:assert/strict');

const {
    calcularRendimiento
} = require('../../utils/dashboardRendimiento');


test(
    'incluye los días sin capital en el promedio',
    () => {

        const resultado = calcularRendimiento(
            '11',
            '3400',
            31
        );

        assert.deepEqual(resultado, {
            capitalPromedio: '109.68',
            rendimientoPorcentaje: '10.03'
        });
    }
);


test(
    'con intereses tardíos y capital cero no hay porcentaje',
    () => {

        const resultado = calcularRendimiento(
            '5',
            '0',
            28
        );

        assert.deepEqual(resultado, {
            capitalPromedio: '0.00',
            rendimientoPorcentaje: null
        });
    }
);


test(
    'un resultado cero con capital sí representa 0 %',
    () => {

        const resultado = calcularRendimiento(
            '0',
            '100',
            1
        );

        assert.equal(
            resultado.rendimientoPorcentaje,
            '0.00'
        );
    }
);


test(
    'conserva pérdidas y redondea el medio hacia afuera',
    () => {

        const resultado = calcularRendimiento(
            '-1',
            '32',
            1
        );

        assert.equal(
            resultado.rendimientoPorcentaje,
            '-3.13'
        );
    }
);


test(
    'usa el promedio exacto antes de redondear',
    () => {

        const resultado = calcularRendimiento(
            '0.01',
            '0.03',
            2
        );

        assert.deepEqual(resultado, {
            capitalPromedio: '0.02',
            rendimientoPorcentaje: '66.67'
        });
    }
);


test(
    'rechaza duraciones inválidas y capital acumulado negativo',
    () => {

        for (const dias of [0, -1, 1.5, '2']) {

            assert.throws(
                () => calcularRendimiento(
                    '1',
                    '10',
                    dias
                ),
                RangeError
            );
        }

        assert.throws(
            () => calcularRendimiento(
                '1',
                '-1',
                1
            ),
            RangeError
        );
    }
);
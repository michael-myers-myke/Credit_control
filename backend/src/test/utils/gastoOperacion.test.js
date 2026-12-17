const test = require('node:test');

const assert = require('node:assert/strict');

const { randomUUID } = require('node:crypto');

const {
    CATEGORIAS_GASTOS,
    normalizarId,
    normalizarDescripcion,
    normalizarCategoria,
    normalizarMotivo,
    normalizarDatosGasto,
    coincidenDatosGasto,
    validarClaveIdempotencia
} = require('../../utils/gastoOperacion');


const datosValidos = {
    rutaId: 1,
    descripcion: 'Transporte ficticio QA',
    monto: '15000.00',
    categoria: 'Transporte',
    fechaOperacion: '2026-12-17'
};


test('Existen ocho categorías autorizadas', () => {

    assert.equal(
        CATEGORIAS_GASTOS.length,
        8
    );

});


test('Normaliza categorías históricas en minúsculas', () => {

    assert.equal(
        normalizarCategoria('transporte'),
        'Transporte'
    );

});


test('Acepta todas las categorías autorizadas', () => {

    for (const categoria of CATEGORIAS_GASTOS) {

        assert.equal(
            normalizarCategoria(categoria),
            categoria
        );

    }

});


test('Rechaza categorías desconocidas', () => {

    assert.throws(
        () => normalizarCategoria('Desconocida'),
        { status: 400 }
    );

});


test('Rechaza categorías nulas', () => {

    assert.throws(
        () => normalizarCategoria(null),
        { status: 400 }
    );

});


test('Normaliza identificadores válidos', () => {

    assert.equal(normalizarId('15'), 15);
    assert.equal(normalizarId(15), 15);

});


test('Rechaza identificadores inválidos', () => {

    for (const valor of [
        0,
        -1,
        1.5,
        true,
        null,
        'abc',
        2147483648
    ]) {

        assert.throws(
            () => normalizarId(valor),
            { status: 400 }
        );

    }

});


test('Elimina espacios exteriores de la descripción', () => {

    assert.equal(
        normalizarDescripcion(' Transporte QA '),
        'Transporte QA'
    );

});


test('Rechaza descripciones vacías o demasiado largas', () => {

    for (const valor of [
        '',
        '   ',
        null,
        'a'.repeat(201)
    ]) {

        assert.throws(
            () => normalizarDescripcion(valor),
            { status: 400 }
        );

    }

});


test('Acepta descripción de 200 caracteres', () => {

    assert.equal(
        normalizarDescripcion('a'.repeat(200)).length,
        200
    );

});


test('Rechaza motivos inferiores a 10 caracteres', () => {

    assert.throws(
        () => normalizarMotivo('Error'),
        { status: 400 }
    );

});


test('Acepta motivos entre 10 y 500 caracteres', () => {

    assert.equal(
        normalizarMotivo('a'.repeat(10)).length,
        10
    );

    assert.equal(
        normalizarMotivo('a'.repeat(500)).length,
        500
    );

});


test('Rechaza motivos superiores a 500 caracteres', () => {

    assert.throws(
        () => normalizarMotivo('a'.repeat(501)),
        { status: 400 }
    );

});


test('Normaliza datos monetarios correctamente', () => {

    const resultado = normalizarDatosGasto({
        ...datosValidos,
        monto: '15000'
    });

    assert.equal(
        resultado.monto,
        '15000.00'
    );

});


test('Rechaza montos inválidos', () => {

    for (const monto of [
        0,
        -1,
        '10.001',
        '10000000000',
        'abc'
    ]) {

        assert.throws(
            () => normalizarDatosGasto({
                ...datosValidos,
                monto
            }),
            { status: 400 }
        );

    }

});


test('Rechaza fechas inválidas', () => {

    assert.throws(
        () => normalizarDatosGasto({
            ...datosValidos,
            fechaOperacion: 'fecha-invalida'
        }),
        { status: 400 }
    );

});


test('Compara montos equivalentes sin punto flotante', () => {

    const operacion = {
        ruta_id: 1,
        descripcion: datosValidos.descripcion,
        monto: '15000.00',
        categoria: 'Transporte',
        fecha_operacion: datosValidos.fechaOperacion
    };

    assert.equal(
        coincidenDatosGasto(
            operacion,
            {
                ...datosValidos,
                monto: '15000'
            }
        ),
        true
    );

});


test('Detecta cambios en los datos originales', () => {

    const operacion = {
        ruta_id: 1,
        descripcion: datosValidos.descripcion,
        monto: '15000.00',
        categoria: 'Transporte',
        fecha_operacion: datosValidos.fechaOperacion
    };

    const cambios = [
        { rutaId: 2 },
        { descripcion: 'Otra descripción' },
        { monto: '15001.00' },
        { categoria: 'Otros' },
        { fechaOperacion: '2026-12-18' }
    ];

    for (const cambio of cambios) {

        assert.equal(
            coincidenDatosGasto(
                operacion,
                {
                    ...datosValidos,
                    ...cambio
                }
            ),
            false
        );

    }

});


test('Normaliza UUID v4', () => {

    const uuid = randomUUID();

    assert.equal(
        validarClaveIdempotencia(
            uuid.toUpperCase()
        ),
        uuid
    );

});


test('Rechaza UUID inválidos', () => {

    assert.throws(
        () => validarClaveIdempotencia('invalido'),
        { status: 400 }
    );

});
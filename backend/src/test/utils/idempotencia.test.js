
const test = require('node:test');

const assert = require('node:assert/strict');

const {
    validarClaveIdempotencia
} = require('../../utils/idempotencia');

const {
    ErrorNegocio
} = require('../../utils/errores');


const CLAVE_VALIDA =
    '550e8400-e29b-41d4-a716-446655440000';


// ID01: aceptar UUID válido

test('Acepta una clave UUID v4 válida', () => {

    assert.equal(
        validarClaveIdempotencia(CLAVE_VALIDA),
        CLAVE_VALIDA
    );

});


// ID02: normalizar mayúsculas

test('Normaliza UUID a minúsculas', () => {

    assert.equal(
        validarClaveIdempotencia(
            CLAVE_VALIDA.toUpperCase()
        ),
        CLAVE_VALIDA
    );

});


// ID03: rechazar clave ausente

test('Rechaza una clave ausente', () => {

    assert.throws(
        () => validarClaveIdempotencia(undefined),
        error =>
            error instanceof ErrorNegocio &&
            error.status === 400
    );

});


// ID04: rechazar formato incorrecto

test('Rechaza una clave con formato inválido', () => {

    assert.throws(
        () => validarClaveIdempotencia('clave-invalida'),
        error =>
            error instanceof ErrorNegocio &&
            error.status === 400
    );

});


// ID05: rechazar tipos incorrectos

test('Rechaza claves que no sean strings', () => {

    const valores = [
        null,
        123,
        {},
        [],
        true
    ];

    for (const valor of valores) {

        assert.throws(
            () => validarClaveIdempotencia(valor),
            error =>
                error instanceof ErrorNegocio &&
                error.status === 400
        );

    }

});


// ID06: rechazar UUID de otra versión

test('Rechaza UUID que no sean versión 4', () => {

    assert.throws(
        () => validarClaveIdempotencia(
            '550e8400-e29b-11d4-a716-446655440000'
        ),
        error =>
            error instanceof ErrorNegocio &&
            error.status === 400
    );

});

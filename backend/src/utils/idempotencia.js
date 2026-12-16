
const { ErrorNegocio } = require('./errores');


// Formato UUID versión 4

const UUID_V4_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;


// Validar y normalizar clave de idempotencia

const validarClaveIdempotencia = clave => {

    if (
        typeof clave !== 'string' ||
        !UUID_V4_REGEX.test(clave)
    ) {

        throw new ErrorNegocio(
            'La cabecera Idempotency-Key debe contener un UUID v4 válido',
            400
        );

    }

    return clave.toLowerCase();

};


module.exports = {
    validarClaveIdempotencia
};

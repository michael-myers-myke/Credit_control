
const { ErrorNegocio } = require('../utils/errores');

const {
    crearCliente
} = require('../models/clientesModel');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    bloquearUsuarioYRuta,
    validarId
} = require('../utils/contextoFinanciero');


// Normalizar identificadores
const normalizarId = (valor, campo) => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor))
    ) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    const id = Number(valor);

    if (!validarId(id)) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    return id;

};


// Validar textos obligatorios
const validarTextoObligatorio = (
    valor,
    campo
) => {

    if (
        typeof valor !== 'string' ||
        valor.trim().length === 0
    ) {
        throw new ErrorNegocio(
            `${campo} es obligatorio`,
            400
        );
    }

    return valor.trim();

};


// Normalizar textos opcionales
const normalizarTextoOpcional = (
    valor,
    campo
) => {

    if (valor == null) {
        return null;
    }

    if (typeof valor !== 'string') {
        throw new ErrorNegocio(
            `${campo} debe ser un texto válido`,
            400
        );
    }

    return valor.trim() || null;

};


// Validar coordenadas opcionales
const normalizarCoordenada = (
    valor,
    minimo,
    maximo,
    campo
) => {

    if (valor == null) {
        return null;
    }

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^-?\d+(\.\d+)?$/.test(String(valor))
    ) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    const coordenada = Number(valor);

    if (
        !Number.isFinite(coordenada) ||
        coordenada < minimo ||
        coordenada > maximo
    ) {
        throw new ErrorNegocio(
            `${campo} debe estar entre ${minimo} y ${maximo}`,
            400
        );
    }

    return coordenada;

};


// Crear cliente de forma transaccional
const crearClienteService = async ({
    datos,
    usuarioId
}) => {

    const {
        nombre,
        documento,
        telefono,
        ruta_id,
        direccion
    } = datos ?? {};

    // Validar objeto dirección
    if (
        !direccion ||
        typeof direccion !== 'object' ||
        Array.isArray(direccion)
    ) {
        throw new ErrorNegocio(
            'La dirección del cliente es obligatoria',
            400
        );
    }

    // Validar identificadores
    const rutaId = normalizarId(
        ruta_id,
        'ruta_id'
    );

    const ciudadId = normalizarId(
        direccion.ciudad_id,
        'ciudad_id'
    );

    // Normalizar datos del cliente
    const nombreNormalizado =
        validarTextoObligatorio(
            nombre,
            'El nombre'
        );

    const documentoNormalizado =
        validarTextoObligatorio(
            documento,
            'El documento'
        );

    const telefonoNormalizado =
        normalizarTextoOpcional(
            telefono,
            'El teléfono'
        );

    // Normalizar dirección
    const direccionNormalizada = {

        ciudad_id: ciudadId,

        direccion: validarTextoObligatorio(
            direccion.direccion,
            'La dirección'
        ),

        referencia: normalizarTextoOpcional(
            direccion.referencia,
            'La referencia'
        ),

        latitud: normalizarCoordenada(
            direccion.latitud,
            -90,
            90,
            'La latitud'
        ),

        longitud: normalizarCoordenada(
            direccion.longitud,
            -180,
            180,
            'La longitud'
        )

    };

    // Iniciar transacción
    return ejecutarTransaccion(async (client) => {

        // Bloquear usuario y ruta
        // Validar permisos y estado actual
        const { usuario, ruta } =
            await bloquearUsuarioYRuta({
                usuarioId,
                rutaId,
                rolesPermitidos: [
                    'admin',
                    'cobrador'
                ],
                client
            });

        // Registrar cliente y dirección
        // utilizando la misma conexión
        const cliente = await crearCliente(
            {
                nombre: nombreNormalizado,
                documento: documentoNormalizado,
                telefono: telefonoNormalizado,
                rutaId: ruta.id,
                creadoPor: usuario.id,
                direccion: direccionNormalizada
            },
            client
        );

        return cliente;

    });

};


module.exports = {
    crearClienteService
};

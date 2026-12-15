
const { ErrorNegocio } = require('./errores');

const {
    obtenerUsuarioParaActualizar
} = require('../models/userModel');

const {
    obtenerRutaParaActualizar
} = require('../models/rutasModel');

const {
    diaCerrado
} = require('../models/cierresModel');

const { hoyColombia } = require('./fechas');


const validarId = (id) => {

    return (
        Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647
    );

};


// Bloquear y validar usuario y ruta
const bloquearUsuarioYRuta = async ({
    usuarioId,
    rutaId,
    rolesPermitidos,
    client
}) => {

    if (!validarId(usuarioId)) {
        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );
    }

    if (!validarId(rutaId)) {
        throw new ErrorNegocio(
            'El ID de la ruta no es válido',
            400
        );
    }

    const usuario = await obtenerUsuarioParaActualizar(
        usuarioId,
        client
    );

    if (!usuario || !usuario.activo) {
        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );
    }

    if (!rolesPermitidos.includes(usuario.rol)) {
        throw new ErrorNegocio(
            'No tienes permisos para realizar esta operación',
            403
        );
    }

    const ruta = await obtenerRutaParaActualizar(
        rutaId,
        client
    );

    if (!ruta) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    if (
        usuario.rol === 'cobrador' &&
        ruta.cobrador_id !== usuario.id
    ) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    if (!ruta.activa) {
        throw new ErrorNegocio(
            'No puedes registrar operaciones en una ruta inactiva',
            409
        );
    }

    return { usuario, ruta };

};


// Mantener compatibilidad con gastos y caja
const bloquearContextoFinanciero = async ({
    usuarioId,
    rutaId,
    rolesPermitidos,
    client
}) => {

    const { usuario, ruta } =
        await bloquearUsuarioYRuta({
            usuarioId,
            rutaId,
            rolesPermitidos,
            client
        });

    const fecha = hoyColombia();

    if (await diaCerrado(ruta.id, fecha, client)) {
        throw new ErrorNegocio(
            'El día está cerrado para esta ruta',
            409
        );
    }

    return {
        usuario,
        ruta,
        fecha
    };

};


module.exports = {
    validarId,
    bloquearUsuarioYRuta,
    bloquearContextoFinanciero
};

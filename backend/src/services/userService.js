const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');

const {
    obtenerUsuarioParaActualizar,
    actualizarUsuario,
    cambiarEstadoUsuario
} = require('../models/userModel');

const {
    tieneRutasActivas
} = require('../models/rutasModel');


const validarId = (valor) => {

    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new ErrorNegocio(
            'ID de usuario inválido',
            400
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor.trim())
    ) {
        throw new ErrorNegocio(
            'ID de usuario inválido',
            400
        );
    }

    const id = Number(valor);

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        throw new ErrorNegocio(
            'ID de usuario inválido',
            400
        );
    }

    return id;

};


const ejecutarTransaccion = async (operacion) => {

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        const resultado = await operacion(client);

        await client.query('COMMIT');

        return resultado;

    } catch (error) {

        await client.query('ROLLBACK');

        if (error.code === '23505') {

            throw new ErrorNegocio(
                'Ya existe un usuario con esos datos',
                409
            );

        }

        throw error;

    } finally {

        client.release();

    }

};


const validarRutasActivas = async (
    usuarioId,
    client
) => {

    const tieneAsignaciones = await tieneRutasActivas(
        usuarioId,
        client
    );

    if (tieneAsignaciones) {

        throw new ErrorNegocio(
            'El usuario tiene rutas activas asignadas. ' +
            'Debes reasignarlas o desactivarlas primero.',
            409
        );

    }

};


const cambiarEstadoUsuarioService = async (
    id,
    activo,
    usuarioAutenticado
) => {

    const usuarioId = validarId(id);

    if (typeof activo !== 'boolean') {

        throw new ErrorNegocio(
            'El estado debe ser un valor booleano',
            400
        );

    }

    if (!usuarioAutenticado) {

        throw new ErrorNegocio(
            'Usuario no autenticado',
            401
        );

    }

    if (usuarioAutenticado.rol !== 'admin') {

        throw new ErrorNegocio(
            'No tienes permisos para esta operación',
            403
        );

    }

    // Proteger la cuenta propia
    if (
        Number(usuarioAutenticado.id) === usuarioId &&
        activo === false
    ) {

        throw new ErrorNegocio(
            'No puedes desactivar tu propia cuenta',
            403
        );

    }

    return ejecutarTransaccion(async (client) => {

        // Bloquear el usuario
        const usuario = await obtenerUsuarioParaActualizar(
            usuarioId,
            client
        );

        if (!usuario) {

            throw new ErrorNegocio(
                'Usuario no encontrado',
                404
            );

        }

        // Comprobar asignaciones antes de desactivar
        if (activo === false) {

            await validarRutasActivas(
                usuarioId,
                client
            );

        }

        return cambiarEstadoUsuario(
            usuarioId,
            activo,
            client
        );

    });

};


const actualizarUsuarioService = async (
    id,
    datos,
    usuarioAutenticado
) => {

    const usuarioId = validarId(id);

    if (!usuarioAutenticado) {

        throw new ErrorNegocio(
            'Usuario no autenticado',
            401
        );

    }

    if (usuarioAutenticado.rol !== 'admin') {

        throw new ErrorNegocio(
            'No tienes permisos para esta operación',
            403
        );

    }

    const { nombre, email, rol } = datos;

    if (
        typeof nombre !== 'string' ||
        nombre.trim().length < 2
    ) {

        throw new ErrorNegocio(
            'Nombre inválido',
            400
        );

    }

    if (
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {

        throw new ErrorNegocio(
            'Correo electrónico inválido',
            400
        );

    }

    if (!['admin', 'cobrador'].includes(rol)) {

        throw new ErrorNegocio(
            'Rol inválido',
            400
        );

    }

    return ejecutarTransaccion(async (client) => {

        const usuario = await obtenerUsuarioParaActualizar(
            usuarioId,
            client
        );

        if (!usuario) {

            throw new ErrorNegocio(
                'Usuario no encontrado',
                404
            );

        }

        // Proteger el rol de la cuenta propia
        if (
            Number(usuarioAutenticado.id) === usuarioId &&
            usuario.rol !== rol
        ) {

            throw new ErrorNegocio(
                'No puedes modificar tu propio rol',
                403
            );

        }

        // Un administrador no debe tener rutas activas
        if (rol !== 'cobrador') {

            await validarRutasActivas(
                usuarioId,
                client
            );

        }

        return actualizarUsuario(
            usuarioId,
            nombre.trim(),
            email.trim().toLowerCase(),
            rol,
            client
        );

    });

};


module.exports = {
    actualizarUsuarioService,
    cambiarEstadoUsuarioService
};
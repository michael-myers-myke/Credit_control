const { crearUsuario, listarUsuarios, obtenerUsuarioPorId, actualizarUsuario, cambiarEstadoUsuario } = require('../models/userModel');
const bcrypt = require('bcrypt');

const {
    actualizarUsuarioService,
    cambiarEstadoUsuarioService
} = require('../services/userService');

const { ErrorNegocio } = require('../utils/errores');




//Funcion del controlador para (Crear usuario)
const crearUsuarioController = async (req, res) => {
    try {
        const { nombre, email, password } = req.body ?? {};

        if (
            typeof nombre !== 'string' ||
            nombre.trim().length < 2
        ) {
            return res.status(400).json({
                message: 'El nombre debe tener al menos 2 caracteres'
            });
        }

        if (
            typeof email !== 'string' ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                message: 'Correo electrónico inválido'
            });
        }

        if (
            typeof password !== 'string' ||
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'La contraseña debe tener al menos 8 caracteres y máximo 72 bytes'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const usuario = await crearUsuario(
            nombre.trim(),
            email.trim(),
            hashedPassword
        );

        return res.status(201).json(usuario);

    } catch (error) {
        res.status(500).json({ msg: "Erro interno del server", error });
    }

}


//Funcion del controlador para (Listar usuarios)
const listarUsuariosController = async (req, res) => {
    try {
        const usuarios = await listarUsuarios();
        return res.status(200).json(usuarios);
    } catch (error) {
        console.error("Ha ocurrido un error con los usuarios", error);
        return res.status(500).json({ msg: "Ha ocurrido un error con el servidor" });
    }
}



//Funcion del controlador para (Listar usuario por id)
const listarUsuarioPorId = async (req, res) => {
    try {
        const id = req.params.id;
        const usuario = await obtenerUsuarioPorId(id);
        if (!usuario) {
            return res.status(404).json({ msg: "Usuario no encontrado" });
        }

        return res.status(200).json(usuario);
    } catch (error) {
        console.error("Error al obtener el usuario", error);
        return res.status(500).json({ msg: "Hubo un error interno del servidor" });
    }
}


//Funcion del controlador para (actualizar usuario por id)

const actualizarUsuarioController = async (req, res) => {

    try {

        const usuario = await actualizarUsuarioService(
            req.params.id,
            req.body ?? {},
            req.user
        );

        return res.status(200).json(usuario);

    } catch (error) {

        if (error instanceof ErrorNegocio) {

            return res.status(error.status).json({
                message: error.message
            });

        }

        console.error(
            'Error al actualizar usuario:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};





// Funcion del controlador (Cambiar estado del usuario)
const cambiarEstadoUsuarioController = async (req, res) => {

    try {

        const usuario = await cambiarEstadoUsuarioService(
            req.params.id,
            req.body?.activo,
            req.user
        );

        return res.status(200).json(usuario);

    } catch (error) {

        if (error instanceof ErrorNegocio) {

            return res.status(error.status).json({
                message: error.message
            });

        }

        console.error(
            'Error al cambiar estado del usuario:',
            error
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    }

};








module.exports = {
    crearUsuarioController,
    listarUsuariosController,
    listarUsuarioPorId,
    actualizarUsuarioController,
    cambiarEstadoUsuarioController
}
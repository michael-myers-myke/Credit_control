const { emit } = require('../app');
const { crearUsuario, listarUsuarios, obtenerUsuarioPorId, actualizarUsuario, eliminarUsuario } = require('../models/userModel');
const bcrypt = require('bcrypt');




//Funcion del controlador para (Crear usuario)
const crearUsuarioController = async (req, res) => {
    try {
        const { nombre, email, password, rol } = req.body;
        if (!nombre || !email || !password || !rol) {
            res.status(400).json({ message: "Datos incompletos para crear el usuario" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const usuario = await crearUsuario(nombre, email, hashedPassword, rol);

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
        const id = req.params.id;
        const { nombre, email, rol } = req.body;

        if (!nombre || !email || !rol) {
            return res.status(400).json({ msg: "Datos incompletos para actualizar el usuario" });
        }

        const usuario = await actualizarUsuario(id, nombre, email, rol);

        if (!usuario) {
            return res.status(404).json({ msg: "El usuario no ha sido encontrado" });
        }

        return res.status(200).json(usuario);
    } catch (error) {
        console.error("Ha ocurrido un error al actualizar el usuario", error);
        return res.status(500).json({ msg: "Ha ocurrido un error interno del servidor" })
    }
}


const eliminarUsuarioController = async (req,res) => {
    try {
        const id = req.params.id;

        const eliminar = await eliminarUsuario(id);

        if(!eliminar) {
            return res.status(404).json({msg: "usuario no encontrado"});
        }

        return res.status(200).json({msg: "Usuario eliminado correctamente"});
    } catch (error) {
        console.error("Ha ocurrido un error con el usuario", error);
        return res.status(500).json({msg: "error interno del servidor"});
    }
}








module.exports = {
    crearUsuarioController,
    listarUsuariosController,
    listarUsuarioPorId,
    actualizarUsuarioController,
    eliminarUsuarioController
}
const { crearUsuario } = require('../models/userModel');
const bcrypt = require('bcrypt');


const crearUsuarioController = async (req, res) => {
    try {
        const { nombre, email, password, rol } = req.body;
        if(!nombre || !email || !password || !rol){
            res.status(400).json({message: "Datos incompletos para crear el usuario"});
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const usuario = await crearUsuario(nombre, email, hashedPassword, rol);

        return res.status(201).json(usuario);

    } catch (error) {
        res.status(500).json({msg: "Erro interno del server", error});
    }

}

module.exports = {
    crearUsuarioController,
}
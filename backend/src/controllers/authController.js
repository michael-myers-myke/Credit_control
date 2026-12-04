const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { buscarUsuarioPorEmail } = require('../models/userModel');



//Funcion login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email y contraseña son obligatorios' });
        }

        const usuario = await buscarUsuarioPorEmail(email);

        const credencialesValidas =
            usuario &&
            usuario.activo &&
            (await bcrypt.compare(password, usuario.password_hash));

        if (!credencialesValidas) {
            return res.status(401).json({ message: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { id: usuario.id, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
        );

        const { password_hash, ...usuarioPublico } = usuario;

        return res.status(200).json({ token, usuario: usuarioPublico });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({ message: 'Error interno del servidor' });
    }
};



module.exports = { login };
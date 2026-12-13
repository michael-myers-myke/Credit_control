const jwt = require('jsonwebtoken');

const {
    obtenerUsuarioPorId
} = require('../models/userModel');


//Funcion Middleware para verificar que el usuario efectivamente si tenga token

const verificarToken = async (req, res, next) => {

    const authHeader = req.headers.authorization;

    // Validar el encabezado de autorización
    const partes = authHeader?.split(' ');

    if (
        !partes ||
        partes.length !== 2 ||
        partes[0] !== 'Bearer' ||
        !partes[1]
    ) {
        return res.status(401).json({
            message: 'Token requerido o formato inválido'
        });
    }

    const token = partes[1];

    let decoded;

    // Verificar firma y expiración del JWT
    try {

        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

    } catch (error) {

        const message =
            error.name === 'TokenExpiredError'
                ? 'Token expirado'
                : 'Token inválido';

        return res.status(401).json({ message });
    }

    // Validar el identificador del usuario
    const id = Number(decoded?.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(401).json({
            message: 'Token inválido'
        });
    }

    // Consultar el estado actual del usuario
    try {

        const usuario = await obtenerUsuarioPorId(id);

        if (!usuario) {
            return res.status(401).json({
                message: 'Usuario no encontrado'
            });
        }

        if (usuario.activo !== true) {
            return res.status(401).json({
                message: 'Tu cuenta se encuentra desactivada'
            });
        }

        // Utilizar los datos actuales de PostgreSQL
        req.user = {
            id: usuario.id,
            rol: usuario.rol
        };

    } catch (error) {

        console.error(
            'Error al verificar usuario:',
            error.message
        );

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }

    next();
};




const permitirRoles = (...rolesPermitidos) => (req, res, next) => {

    if (!req.user) {
        return res.status(401).json({
            message: 'Usuario no autenticado'
        });
    }

    if (!rolesPermitidos.includes(req.user.rol)) {
        return res.status(403).json({
            message: 'No tienes permiso para esta acción'
        });
    }

    next();
};


module.exports = { verificarToken, permitirRoles };
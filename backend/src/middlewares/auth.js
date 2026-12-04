const jwt = require('jsonwebtoken');


//Funcion Middleware para verificar que el usuario efectivamente si tenga token
const verificarToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ msg: "token requerido no tienes autorizacion" });
    }

    const token = authHeader.split(' ')[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        const message =
            error.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido';
        return res.status(401).json({ message });
    }

    next();
};


const permitirRoles = (...rolesPermitidos) => (req, res, next) => {
    if (!rolesPermitidos.includes(req.user.rol)) {
        return res.status(403).json({ message: 'No tienes permiso para esta acción' });
    }
    next();
};

module.exports = { verificarToken, permitirRoles };
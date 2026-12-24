const { enProduccion } = require('../produccion');
const permitirRegistroGastosQA = (req, res, next) => {

    const habilitado =
        enProduccion() || (process.env.NODE_ENV === 'development' &&
        process.env.GASTOS_REGISTRO_QA === 'true');

    if (!habilitado) {

        return res.status(403).json({
            message: 'Las operaciones de gastos están deshabilitadas',
            codigo: 'REGISTRO_GASTOS_QA_DESHABILITADO'
        });

    }

    return next();
};


module.exports = {
    permitirRegistroGastosQA
};
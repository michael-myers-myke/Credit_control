const { enProduccion } = require('../produccion');
const permitirRegistroPagosQA = (
    req,
    res,
    next
) => {

    const habilitado =
        enProduccion() || (process.env.NODE_ENV === 'development' &&
        process.env.PAGOS_REGISTRO_QA === 'true');

    if (!habilitado) {

        return res.status(403).json({
            message: 'El registro de pagos QA está deshabilitado',
            codigo: 'REGISTRO_QA_DESHABILITADO'
        });

    }

    return next();

};


module.exports = {
    permitirRegistroPagosQA
};
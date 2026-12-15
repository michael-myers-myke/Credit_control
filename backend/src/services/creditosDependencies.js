const pool = require('../db/pool');

const { hoyColombia } = require('../utils/fechas');

const {
    obtenerUsuarioParaActualizar
} = require('../models/userModel');

const {
    obtenerRutaParaActualizar
} = require('../models/rutasModel');

const {
    obtenerRutaDeCredito,
    obtenerCreditoParaActualizar,
    tienePagosAsociados,
    anularCredito
} = require('../models/creditosModel');

const {
    existenCierresDesdeFecha
} = require('../models/cierresModel');

const {
    obtenerDevolucionPorCredito,
    registrarDevolucionCredito
} = require('../models/cajaModel');


module.exports = {
    pool,
    hoyColombia,
    obtenerUsuarioParaActualizar,
    obtenerRutaParaActualizar,
    obtenerRutaDeCredito,
    obtenerCreditoParaActualizar,
    tienePagosAsociados,
    anularCredito,
    existenCierresDesdeFecha,
    obtenerDevolucionPorCredito,
    registrarDevolucionCredito
};
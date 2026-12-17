const express = require('express');

const {
    registrarPagoController,
    listarPagosController,
    listarPagosPorCreditoController,
    listarCuotasPendientesController,
    obtenerResumenPagosController,
    verificarOperacionPagoController
} = require('../controllers/pagosController');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');


const router = express.Router();


router.use(verificarToken);


// Cuotas pendientes
router.get(
    '/cuotas-pendientes',
    permitirRoles('admin', 'cobrador'),
    listarCuotasPendientesController
);


// Indicadores
router.get(
    '/resumen',
    permitirRoles('admin', 'cobrador'),
    obtenerResumenPagosController
);


// Verificar operación
router.get(
    '/operaciones/:idempotencyKey',
    permitirRoles('admin', 'cobrador'),
    verificarOperacionPagoController
);


// Historial por crédito
router.get(
    '/credito/:creditoId',
    permitirRoles('admin', 'cobrador'),
    listarPagosPorCreditoController
);


// Historial general
router.get(
    '/',
    permitirRoles('admin', 'cobrador'),
    listarPagosController
);


// Registrar pago
router.post(
    '/',
    permitirRoles('admin', 'cobrador'),
    registrarPagoController
);


module.exports = router;
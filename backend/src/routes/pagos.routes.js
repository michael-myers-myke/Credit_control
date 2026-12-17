const express = require('express');

const {
    registrarPagoController,
    listarPagosController,
    listarPagosPorCreditoController,
    listarCuotasPendientesController,
    obtenerResumenPagosController,
    verificarOperacionPagoController,
    listarOperacionesRevisionController,
    descartarOperacionPagoController
} = require('../controllers/pagosController');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');

const {
    permitirRegistroPagosQA
} = require('../middlewares/pagosQA');


const router = express.Router();


// Evitar almacenamiento de respuestas financieras.
router.use((req, res, next) => {

    res.set('Cache-Control', 'no-store');

    next();

});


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


// Operaciones en revisión
router.get(
    '/operaciones/revision',
    permitirRoles('admin'),
    listarOperacionesRevisionController
);


// Verificar operación propia
router.get(
    '/operaciones/:idempotencyKey',
    permitirRoles('admin', 'cobrador'),
    verificarOperacionPagoController
);


// Resolución administrativa
router.patch(
    '/operaciones/:usuarioId/:idempotencyKey/descartar',
    permitirRoles('admin'),
    permitirRegistroPagosQA,
    descartarOperacionPagoController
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
    permitirRegistroPagosQA,
    registrarPagoController
);


module.exports = router;
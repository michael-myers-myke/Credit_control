
const express = require('express');

const {
    crearCreditoController,
    listarCreditosController,
    obtenerCreditoController,
    anularCreditoController,
    vistaPreviaCreditoController,
    verificarOperacionCreditoController
} = require('../controllers/creditosController');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');


const router = express.Router();


router.use(verificarToken);


// Vista previa QA
router.post(
    '/vista-previa',
    permitirRoles('admin', 'cobrador'),
    vistaPreviaCreditoController
);


// Verificar operación de crédito QA
router.get(
    '/operaciones/:idempotencyKey',
    permitirRoles('admin', 'cobrador'),
    verificarOperacionCreditoController
);


// Crear crédito
router.post(
    '/',
    permitirRoles('admin', 'cobrador'),
    crearCreditoController
);


// Listar créditos
router.get(
    '/',
    permitirRoles('admin', 'cobrador'),
    listarCreditosController
);


// Obtener crédito por ID
router.get(
    '/:id',
    permitirRoles('admin', 'cobrador'),
    obtenerCreditoController
);


// Anular crédito
router.patch(
    '/:id/anular',
    permitirRoles('admin'),
    anularCreditoController
);


module.exports = router;

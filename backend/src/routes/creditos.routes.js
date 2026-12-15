const express = require('express');
const {
    crearCreditoController,
    listarCreditosController,
    obtenerCreditoController,
    anularCreditoController
} = require('../controllers/creditosController');
const {verificarToken, permitirRoles} = require('../middlewares/auth');

const router = express.Router();


router.use(verificarToken);


router.post('/', permitirRoles('admin', 'cobrador'), crearCreditoController);
router.get('/', permitirRoles('admin', 'cobrador'), listarCreditosController);
router.get('/:id', permitirRoles('admin', 'cobrador'), obtenerCreditoController);
router.patch(
    '/:id/anular',
    permitirRoles('admin'),
    anularCreditoController
);

module.exports = router;

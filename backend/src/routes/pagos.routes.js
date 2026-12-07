const express = require('express');
const {
    registrarPagoController,
    listarPagosController,
    listarPagosPorCreditoController
} = require('../controllers/pagosController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');


const router = express.Router();

router.use(verificarToken);


router.post('/', permitirRoles('admin', 'cobrador'), registrarPagoController);
router.get('/', permitirRoles('admin', 'cobrador'), listarPagosController);
router.get('/credito/:creditoId', permitirRoles('admin', 'cobrador'), listarPagosPorCreditoController);


module.exports = router;
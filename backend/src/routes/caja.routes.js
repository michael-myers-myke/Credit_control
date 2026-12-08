const express = require('express');
const {
    crearMovimientoController,
    listarMovimientosController,
    consultarCajaController
} = require('../controllers/cajaController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');


const router = express.Router();

router.use(verificarToken);


router.post('/movimientos', permitirRoles('admin'), crearMovimientoController);
router.get('/movimientos', permitirRoles('admin', 'cobrador'), listarMovimientosController);
router.get('/', permitirRoles('admin', 'cobrador'), consultarCajaController);


module.exports = router;
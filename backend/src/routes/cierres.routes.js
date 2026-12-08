const express = require('express');
const {
    cerrarDiaController,
    reabrirDiaController,
    listarCierresController,
} = require('../controllers/cierresController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

const router = express.Router();

router.use(verificarToken);

router.post('/', permitirRoles('admin', 'cobrador'), cerrarDiaController);
router.post('/reabrir', permitirRoles('admin'), reabrirDiaController);
router.get('/', permitirRoles('admin', 'cobrador'), listarCierresController);

module.exports = router;
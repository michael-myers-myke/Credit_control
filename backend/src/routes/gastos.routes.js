const express = require('express');
const { crearGastoController, listarGastosController } = require('../controllers/gastosController');
const { verificarToken, permitirRoles } = require('../middlewares/auth');


const router = express.Router();


router.use(verificarToken);


router.post('/', permitirRoles('admin', 'cobrador'), crearGastoController);
router.get('/', permitirRoles('admin', 'cobrador'), listarGastosController);

module.exports = router;
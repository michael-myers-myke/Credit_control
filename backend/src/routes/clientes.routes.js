const express = require('express');
const {
    crearClienteController,
    listarClientesController,
    obtenerClienteController
} = require('../controllers/clientesController');

const {verificarToken, permitirRoles} = require('../middlewares/auth');


const router = express.Router();

router.use(verificarToken);


router.post('/', permitirRoles('admin', 'cobrador'), crearClienteController);
router.get('/', permitirRoles('admin', 'cobrador'), listarClientesController);
router.get('/:id', permitirRoles('admin', 'cobrador'), obtenerClienteController);

module.exports = router;


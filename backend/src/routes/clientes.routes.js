
const express = require('express');

const {
    cambiarEstadoClienteController,
    crearClienteController,
    listarClientesController,
    obtenerClienteController,
    actualizarClienteController
} = require('../controllers/clientesController');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');


const router = express.Router();


// Autenticación obligatoria
router.use(verificarToken);


// Crear cliente
router.post(
    '/',
    permitirRoles('admin', 'cobrador'),
    crearClienteController
);


// Listar clientes
router.get(
    '/',
    permitirRoles('admin', 'cobrador'),
    listarClientesController
);


// Obtener cliente por ID
router.get(
    '/:id',
    permitirRoles('admin', 'cobrador'),
    obtenerClienteController
);


// Actualizar cliente y dirección principal
router.put(
    '/:id',
    permitirRoles('admin', 'cobrador'),
    actualizarClienteController
);


router.patch('/:id/estado', permitirRoles('admin'), cambiarEstadoClienteController);

module.exports = router;


const express = require('express');

const {
    crearRutaController,
    listarRutasController,
    listarRutasPorIdController,
    actualizarRutaController,
    cambiarEstadoRutaController
} = require('../controllers/rutasController');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');

const router = express.Router();


router.use(verificarToken);


// Consultas
router.get(
    '/',
    permitirRoles('admin', 'cobrador'),
    listarRutasController
);

router.get(
    '/:id',
    permitirRoles('admin', 'cobrador'),
    listarRutasPorIdController
);


// Crear ruta
router.post(
    '/',
    permitirRoles('admin'),
    crearRutaController
);


// Actualizar ruta
router.put(
    '/:id',
    permitirRoles('admin'),
    actualizarRutaController
);


// Cambiar estado
router.patch(
    '/:id/estado',
    permitirRoles('admin'),
    cambiarEstadoRutaController
);


module.exports = router;

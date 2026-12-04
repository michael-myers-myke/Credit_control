const express = require('express');
const {
    crearCiudadController,
    listarCiudadesController,
    listarCiudadPorIdController,
    actualizarCiudadController
} = require('../controllers/ciudadesController');

const { verificarToken, permitirRoles } = require('../middlewares/auth');



const router = express.Router();


router.use(verificarToken);

router.post('/', permitirRoles('admin'), crearCiudadController);
router.get('/', listarCiudadesController);
router.get('/:id', listarCiudadPorIdController);
router.put('/:id', permitirRoles('admin'), actualizarCiudadController);



module.exports = router;

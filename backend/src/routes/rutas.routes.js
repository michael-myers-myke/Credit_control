const express = require('express');
const {
    crearRutaController,
    listarRutasController,
    listarRutasPorIdController,
    actualizarRutaController

} = require('../controllers/rutasController');


const { verificarToken, permitirRoles } = require('../middlewares/auth');

const router = express.Router();


router.use(verificarToken);

router.post('/', permitirRoles('admin'), crearRutaController);
router.get('/', listarRutasController);
router.get('/:id', listarRutasPorIdController);
router.put('/:id', permitirRoles('admin'), actualizarRutaController);



module.exports = router;
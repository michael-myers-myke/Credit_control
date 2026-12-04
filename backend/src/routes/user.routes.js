
const express = require('express');
const {
    crearUsuarioController,
    listarUsuariosController,
    listarUsuarioPorId,
    actualizarUsuarioController,
} = require('../controllers/userController');

const { verificarToken, permitirRoles } = require('../middlewares/auth');

const router = express.Router();

router.use(verificarToken, permitirRoles('admin'));


router.post('/', crearUsuarioController);
router.get('/', listarUsuariosController);
router.get('/:id', listarUsuarioPorId);
router.put('/:id', actualizarUsuarioController);



module.exports = router;
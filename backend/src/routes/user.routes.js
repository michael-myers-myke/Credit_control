
const express = require('express');
const {
    crearUsuarioController,
    listarUsuariosController,
    listarUsuarioPorId,
    actualizarUsuarioController,
    eliminarUsuarioController } = require('../controllers/userController');

const router = express.Router();


router.post('/', crearUsuarioController);
router.get('/', listarUsuariosController);
router.get('/:id', listarUsuarioPorId);
router.put('/:id', actualizarUsuarioController);
router.delete('/:id', eliminarUsuarioController);


module.exports = router;
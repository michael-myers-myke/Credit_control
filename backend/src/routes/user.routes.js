
const express = require('express');
const { crearUsuarioController } = require('../controllers/userController');

const router = express.Router();


router.post('/', crearUsuarioController);


module.exports = router;
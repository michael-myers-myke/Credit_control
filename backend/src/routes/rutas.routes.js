const express = require('express');
const { crearRutaController } = require('../controllers/rutasController');


const { verificarToken, permitirRoles } = require('../middlewares/auth');

const router = express.Router();


router.use(verificarToken);

router.post('/', permitirRoles('admin'), crearRutaController);


module.exports = router;
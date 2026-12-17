const express = require('express');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth');

const {
    permitirRegistroGastosQA
} = require('../middlewares/gastosQA');

const {
    crearGastoController,
    listarGastosController,
    verificarOperacionController,
    listarRevisionController,
    descartarOperacionController,
    anularGastoController
} = require('../controllers/gastosController');


const router = express.Router();


router.use((req, res, next) => {

    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    next();

});


router.use(verificarToken);


// Consultar historial.

router.get(
    '/',
    permitirRoles('admin', 'cobrador'),
    listarGastosController
);


// Revisión administrativa.
// Debe estar antes de /operaciones/:uuid.

router.get(
    '/operaciones/revision',
    permitirRoles('admin'),
    listarRevisionController
);


// Verificar operación propia.

router.get(
    '/operaciones/:uuid',
    permitirRoles('admin', 'cobrador'),
    verificarOperacionController
);


// Registrar gasto.

router.post(
    '/',
    permitirRoles('admin', 'cobrador'),
    permitirRegistroGastosQA,
    crearGastoController
);


// Descartar operación.

router.patch(
    '/operaciones/:usuarioId/:uuid/descartar',
    permitirRoles('admin'),
    permitirRegistroGastosQA,
    descartarOperacionController
);


// Anular gasto.

router.patch(
    '/:id/anular',
    permitirRoles('admin'),
    permitirRegistroGastosQA,
    anularGastoController
);


module.exports = router;
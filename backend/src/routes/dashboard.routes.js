const router = require('express').Router();


const {

    verificarToken,

    permitirRoles

} = require('../middlewares/auth');


const {

    resumenDashboard

} = require('../controllers/dashboardResumenController');


const {

    obtenerEvolucion

} = require('../services/dashboardEvolucionService');


const {

    ErrorNegocio

} = require('../utils/errores');


const {
    obtenerRendimiento
} = require('../services/dashboardRendimientoService');

const {
    obtenerCartera
} = require('../services/dashboardCarteraService');


// ==========================================
// CONSULTAR RESUMEN FINANCIERO
// ==========================================

router.get(

    '/resumen',


    // Evitar almacenamiento de información
    // financiera en cachés HTTP.

    (req, res, next) => {

        res.set(

            'Cache-Control',

            'private, no-store'

        );

        next();

    },


    verificarToken,


    permitirRoles(

        'admin',

        'cobrador'

    ),


    resumenDashboard

);


// ==========================================
// CONSULTAR EVOLUCIÓN FINANCIERA
// ==========================================

router.get(

    '/evolucion',


    verificarToken,


    permitirRoles(

        'admin',

        'cobrador'

    ),


    async (req, res) => {


        res.set(

            'Cache-Control',

            'private, no-store'

        );


        try {


            const datos = await obtenerEvolucion(

                req.user,

                req.query

            );


            return res.json(datos);


        } catch (error) {


            // Errores de negocio.

            if (error instanceof ErrorNegocio) {

                return res

                    .status(error.status)

                    .json({

                        message: error.message

                    });

            }


            // Errores internos.

            console.error(

                'Error en evolución:',

                error.message

            );


            return res

                .status(500)

                .json({

                    message:

                        'No se pudo consultar la evolución'

                });

        }

    }

);



// ======================================================
// GET /api/dashboard/rendimiento
// Rendimiento financiero y clasificación de rutas
// Acceso exclusivo para administradores
// ======================================================

router.get(
    '/rendimiento',

    (req, res, next) => {

        res.set(
            'Cache-Control',
            'private, no-store'
        );

        next();
    },

    verificarToken,

    permitirRoles('admin'),

    async (req, res) => {

        try {

            const datos = await obtenerRendimiento(
                req.user,
                req.query
            );

            return res.json(datos);

        } catch (error) {

            if (error instanceof ErrorNegocio) {

                return res.status(error.status).json({
                    message: error.message
                });
            }

            console.error(
                'Error en rendimiento',
                error.message
            );

            return res.status(500).json({
                message: 'No se pudo consultar el rendimiento'
            });
        }
    }
);



// ======================================================
// GET /api/dashboard/cartera
// Salud financiera de la cartera
// ======================================================

router.get(

    '/cartera',

    (req, res, next) => {

        res.set(
            'Cache-Control',
            'private, no-store'
        );

        next();
    },

    verificarToken,

    permitirRoles(
        'admin',
        'cobrador'
    ),

    async (req, res) => {

        try {

            return res.json(

                await obtenerCartera(
                    req.user,
                    req.query
                )
            );

        } catch (error) {

            if (error instanceof ErrorNegocio) {

                return res.status(
                    error.status
                ).json({

                    message: error.message
                });
            }


            console.error(
                'Error al consultar cartera',
                error.message
            );


            return res.status(500).json({

                message: 'No se pudo consultar la cartera'
            });
        }
    }
);



// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = router;
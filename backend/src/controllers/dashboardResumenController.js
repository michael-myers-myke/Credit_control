const {

    obtenerResumen

} = require('../services/dashboardResumenService');


const {

    ErrorNegocio

} = require('../utils/errores');


// ==========================================
// CONSULTAR RESUMEN DEL DASHBOARD
// ==========================================

async function resumenDashboard(

    req,

    res

) {

    try {


        // Obtener usuario autenticado
        // y filtros de consulta.

        const datos = await obtenerResumen(

            req.user,

            req.query

        );


        // Respuesta exitosa.

        return res.json(datos);


    } catch (error) {


        // ==================================
        // ERRORES DE NEGOCIO
        // ==================================

        if (error instanceof ErrorNegocio) {

            return res

                .status(error.status)

                .json({

                    message: error.message

                });

        }


        // ==================================
        // ERRORES INTERNOS
        // ==================================

        console.error(

            'Error en Dashboard:',

            error.message

        );


        return res

            .status(500)

            .json({

                message:

                    'No se pudo consultar el resumen'

            });

    }

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    resumenDashboard

};
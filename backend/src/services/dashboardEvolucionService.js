const {

    filtros

} = require('./dashboardResumenService');


const {

    serieDiaria

} = require('../models/dashboardEvolucion');


const {

    ejecutarTransaccion

} = require('../utils/transacciones');


const {

    ErrorNegocio

} = require('../utils/errores');


// ==========================================
// OBTENER EVOLUCIÓN FINANCIERA
// ==========================================

async function obtenerEvolucion(

    usuario,

    query = {},

    pool

) {


    // ======================================
    // VALIDAR USUARIO
    // ======================================

    if (

        !Number.isInteger(usuario?.id) ||

        usuario.id <= 0 ||

        !['admin', 'cobrador'].includes(

            usuario.rol

        )

    ) {

        throw new ErrorNegocio(

            'Acceso denegado',

            403

        );

    }


    // ======================================
    // VALIDAR FILTROS
    // ======================================

    const {

        rutaId,

        periodos

    } = filtros(query);


    // ======================================
    // LIMITAR EXTENSIÓN DE LA SERIE DIARIA
    // ======================================

    if (

        periodos.actual.dias > 366 ||

        periodos.comparacion?.dias > 366

    ) {

        throw new ErrorNegocio(

            'Selecciona hasta 366 días por serie',

            400

        );

    }


    // ======================================
    // TRANSACCIÓN DE SOLO LECTURA
    // ======================================

    return ejecutarTransaccion(

        async db => {


            await db.query(

                'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY'

            );


            // ==============================
            // CONSULTAR UN PERIODO
            // ==============================

            const leer = p => serieDiaria(

                db,

                usuario,

                rutaId,

                p

            );


            // ==============================
            // SERIE ACTUAL
            // ==============================

            const actual = await leer(

                periodos.actual

            );


            // Ruta inexistente o fuera del
            // alcance del usuario autenticado.

            if (

                rutaId !== null &&

                !actual.length

            ) {

                throw new ErrorNegocio(

                    'Ruta no disponible',

                    404

                );

            }


            // ==============================
            // SERIE ANTERIOR
            // ==============================

            const anterior = periodos.comparacion

                ? await leer(

                    periodos.comparacion

                )

                : null;


            // ==============================
            // RESULTADO
            // ==============================

            return {

                periodos,

                actual,

                anterior

            };

        },

        pool

    );

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    obtenerEvolucion

};
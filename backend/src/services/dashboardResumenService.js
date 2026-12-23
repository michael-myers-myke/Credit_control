const {

    ErrorNegocio

} = require('../utils/errores');


const {

    ejecutarTransaccion

} = require('../utils/transacciones');


const {

    resolverPeriodo

} = require('../utils/dashboardPeriodos');


const {

    consultarBaseDashboard

} = require('../models/dashboardConsultas');


const {

    consolidarConCaja

} = require('../utils/dashboardCaja');


const {

    compararResumen

} = require('../utils/dashboardVariaciones');


// ==========================================
// VALIDAR FILTROS DEL DASHBOARD
// ==========================================

function filtros(query) {


    const claves = [

        'periodo',

        'comparar',

        'desde',

        'hasta',

        'ruta_id'

    ];


    // Rechazar parámetros desconocidos,
    // repetidos o con estructuras inválidas.

    for (const [k, v] of Object.entries(query)) {

        if (

            !claves.includes(k) ||

            typeof v !== 'string'

        ) {

            throw new ErrorNegocio(

                'Filtro inválido o repetido',

                400

            );

        }

    }


    const {

        periodo,

        comparar,

        desde,

        hasta,

        ruta_id

    } = query;


    // ======================================
    // VALIDAR FECHAS PERSONALIZADAS
    // ======================================

    if (

        periodo !== 'personalizado' &&

        (

            desde !== undefined ||

            hasta !== undefined

        )

    ) {

        throw new ErrorNegocio(

            'Usa periodo=personalizado para enviar fechas',

            400

        );

    }


    // ======================================
    // VALIDAR IDENTIFICADOR DE RUTA
    // ======================================

    if (

        ruta_id !== undefined &&

        (

            !/^[1-9]\d*$/.test(ruta_id) ||

            Number(ruta_id) > 2147483647

        )

    ) {

        throw new ErrorNegocio(

            'Ruta inválida',

            400

        );

    }


    // ======================================
    // RESOLVER PERIODOS FINANCIEROS
    // ======================================

    try {

        return {

            rutaId:

                ruta_id === undefined

                    ? null

                    : Number(ruta_id),


            periodos: resolverPeriodo({

                periodo,

                comparar,

                desde,

                hasta

            })

        };

    } catch (error) {

        if (error instanceof RangeError) {

            throw new ErrorNegocio(

                error.message,

                400

            );

        }

        throw error;

    }

}


// ==========================================
// CONTROLAR VISIBILIDAD DE INFORMACIÓN
// ==========================================

function vista(datos, admin) {


    // Administrador con acceso al resumen
    // financiero completo.

    if (admin) {

        return datos;

    }


    // Información operativa del cobrador.

    const reducir = r => r && ({

        recaudado: r.recaudado,

        gastos: r.gastos

    });


    return {

        general: reducir(

            datos.general

        ),


        rutas: datos.rutas.map(({

            rutaId,

            nombre,

            resumen

        }) => ({

            rutaId,

            nombre,

            resumen: reducir(resumen)

        }))

    };

}


// ==========================================
// OBTENER RESUMEN DEL DASHBOARD
// ==========================================

async function obtenerResumen(

    usuario,

    query = {},

    pool

) {


    // ======================================
    // VALIDAR USUARIO
    // ======================================

    if (

        !['admin', 'cobrador'].includes(

            usuario?.rol

        ) ||

        !Number.isInteger(usuario.id) ||

        usuario.id <= 0

    ) {

        throw new ErrorNegocio(

            'Acceso denegado',

            403

        );

    }


    // ======================================
    // PREPARAR FILTROS
    // ======================================

    const {

        rutaId,

        periodos

    } = filtros(query);


    const admin = usuario.rol === 'admin';


    // ======================================
    // TRANSACCIÓN FINANCIERA DE SOLO LECTURA
    // ======================================

    return ejecutarTransaccion(

        async db => {


            // Mantener una misma versión
            // de los datos entre consultas.

            await db.query(

                'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY'

            );


            // ==============================
            // CONSULTAR UN PERIODO
            // ==============================

            async function leer(p) {


                const filas =

                    await consultarBaseDashboard(

                        db,

                        usuario,

                        {

                            ...p,

                            rutaId

                        }

                    );


                // Ruta inexistente o fuera
                // del alcance del usuario.

                if (

                    rutaId !== null &&

                    !filas.length

                ) {

                    throw new ErrorNegocio(

                        'Ruta no disponible',

                        404

                    );

                }


                // Consolidar información financiera
                // y aplicar permisos.

                return vista(

                    consolidarConCaja(

                        filas,

                        p

                    ),

                    admin

                );

            }


            // ==============================
            // PERIODO ACTUAL
            // ==============================

            const actual = await leer(

                periodos.actual

            );


            // ==============================
            // PERIODO DE COMPARACIÓN
            // ==============================

            const anterior = periodos.comparacion

                ? await leer(

                    periodos.comparacion

                )

                : null;


            // ==============================
            // CALCULAR VARIACIONES
            // ==============================

            const variacion = compararResumen(

                actual.general,

                anterior?.general,

                periodos

            );


            // ==============================
            // RESTRINGIR VARIACIONES VISIBLES
            // PARA EL COBRADOR
            // ==============================

            if (!admin && variacion) {

                const {

                    recaudado,

                    gastos

                } = variacion.indicadores;


                variacion.indicadores = {

                    recaudado,

                    gastos

                };

            }


            // ==============================
            // RESPUESTA CONSOLIDADA
            // ==============================

            return {

                periodos,

                actual,

                anterior,

                variacion

            };

        },

        pool

    );

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    obtenerResumen,
    filtros

};
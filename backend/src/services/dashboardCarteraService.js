const {
    filtros
} = require('./dashboardResumenService');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    consultarCarteraAlCorte
} = require('../models/dashboardCarteraModel');

const {
    compararCartera
} = require('../utils/dashboardCarteraComparacion');


/**
 * Indicadores operativos disponibles
 * para el cobrador.
 */
function operativo(r) {

    const {
        creditosActivos,
        creditosAlDia,
        creditosEnMora,
        cuotasEnMora,
        montoVencido
    } = r;

    return {
        creditosActivos,
        creditosAlDia,
        creditosEnMora,
        cuotasEnMora,
        montoVencido
    };
}


/**
 * Construye la respuesta autorizada
 * para usuarios con rol de cobrador.
 */
function vistaCobrador({
    actual,
    anterior,
    variacion
}) {

    const resumen = r => ({

        ...operativo(r),

        rangos: r.rangos,

        morosidadPorCreditos:
            r.morosidadPorCreditos
    });


    const corte = c => c && ({

        corte: c.corte,

        general: resumen(c.general),

        rutas: c.rutas.map(r => ({

            rutaId: r.rutaId,

            nombre: r.nombre,

            resumen: resumen(r.resumen)
        }))
    });


    const cambio = r => ({

        ...operativo(r),

        morosidadCreditosPP:
            r.morosidadCreditosPP,

        cambios: r.cambios
    });


    return {

        actual: corte(actual),

        anterior: corte(anterior),

        variacion: variacion && {

            general: cambio(
                variacion.general
            ),

            rutas: variacion.rutas.map(
                r => ({

                    rutaId: r.rutaId,

                    ...cambio(r)
                })
            )
        }
    };
}


/**
 * Obtiene la salud de la cartera
 * correspondiente a los períodos solicitados.
 */
async function obtenerCartera(
    usuario,
    query = {},
    pool
) {

    // Validar usuario autenticado.

    if (
        !['admin', 'cobrador'].includes(usuario?.rol) ||
        !Number.isSafeInteger(usuario.id) ||
        usuario.id <= 0
    ) {

        throw new ErrorNegocio(
            'Acceso denegado',
            403
        );
    }


    // Reutilizar los filtros del Dashboard.

    const {
        rutaId,
        periodos
    } = filtros(query);


    const datos = await ejecutarTransaccion(

        async db => {

            // Mantener una misma instantánea
            // durante las consultas.

            await db.query(
                'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY'
            );


            // Consultar la cartera al cierre
            // de cada período.

            async function leer({
                hasta: corte
            }) {

                const filas =
                    await consultarCarteraAlCorte(

                        db,

                        usuario,

                        {
                            corte,
                            rutaId
                        }
                    );


                return {
                    corte,
                    filas
                };
            }


            const actual = await leer(
                periodos.actual
            );


            const anterior = periodos.comparacion

                ? await leer(
                    periodos.comparacion
                )

                : null;


            return compararCartera(
                actual,
                anterior
            );
        },

        pool
    );


    // Aplicar restricciones según el rol.

    const vista = usuario.rol === 'admin'

        ? datos

        : vistaCobrador(datos);


    return {

        periodos,

        ...vista
    };
}


module.exports = {
    obtenerCartera
};
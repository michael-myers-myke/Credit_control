const { ErrorNegocio } = require('../utils/errores');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    filtros
} = require('./dashboardResumenService');

const {
    consultarBaseDashboard
} = require('../models/dashboardConsultas');

const {
    consultarCapitalDias
} = require('../models/dashboardCapital');

const {
    consolidarConCaja
} = require('../utils/dashboardCaja');

const {
    calcularRendimiento
} = require('../utils/dashboardRendimiento');

const {
    compararResumen
} = require('../utils/dashboardVariaciones');

const {
    aCentavos,
    aTexto
} = require('../utils/dinero');

const {
    clasificarRutas
} = require('../utils/dashboardClasificacion');

const {
    distribuirFinanzas
} = require('../utils/dashboardDistribucion');


/**
 * Compara los indicadores financieros
 * y el rendimiento de una ruta.
 */
function compararRuta(
    actual,
    anterior,
    periodos
) {

    const variacion = compararResumen(
        actual,
        anterior,
        periodos
    );

    if (!variacion) {
        return null;
    }

    const a = actual.rendimientoPorcentaje;

    const b = anterior.rendimientoPorcentaje;

    const puntos =
        variacion.distintaDuracion ||
            a === null ||
            b === null
            ? null
            : aTexto(
                aCentavos(a) - aCentavos(b)
            );

    return {
        ...variacion,
        rendimientoPuntosPorcentuales: puntos
    };
}


/**
 * Obtiene el rendimiento financiero
 * individual de las rutas.
 */
async function obtenerRendimiento(
    usuario,
    query = {},
    pool
) {

    if (
        usuario?.rol !== 'admin' ||
        !Number.isSafeInteger(usuario.id) ||
        usuario.id <= 0
    ) {
        throw new ErrorNegocio(
            'Acceso denegado',
            403
        );
    }

    const {
        rutaId,
        periodos
    } = filtros(query);

    return ejecutarTransaccion(async db => {

        await db.query(
            'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY'
        );


        /**
         * Consulta y consolida un período.
         */
        async function leer(periodo) {

            const opciones = {
                ...periodo,
                rutaId
            };

            const filas = await consultarBaseDashboard(
                db,
                usuario,
                opciones
            );

            if (
                rutaId !== null &&
                !filas.length
            ) {
                throw new ErrorNegocio(
                    'Ruta no disponible',
                    404
                );
            }

            const { rutas } = consolidarConCaja(
                filas,
                periodo
            );

            const capital = await consultarCapitalDias(
                db,
                usuario,
                opciones
            );

            const porId = new Map(
                capital.map(c => [
                    c.rutaId,
                    c.capitalDias
                ])
            );

            return rutas.map(({
                rutaId,
                nombre,
                resumen
            }) => {

                if (!porId.has(rutaId)) {
                    throw new Error(
                        'Falta capital de la ruta'
                    );
                }

                const rendimiento = calcularRendimiento(
                    resumen.resultadoOperativo,
                    porId.get(rutaId),
                    periodo.dias
                );

                return {
                    rutaId,
                    nombre,
                    datos: {
                        ...resumen,
                        ...rendimiento
                    }
                };
            });
        }


        // Consultar el período actual.

        const actuales = await leer(
            periodos.actual
        );


        // Consultar el período de comparación.

        const previas = periodos.comparacion
            ? await leer(periodos.comparacion)
            : [];


        // Organizar las rutas anteriores por ID.

        const porId = new Map(
            previas.map(r => [
                r.rutaId,
                r.datos
            ])
        );


        // Unificar los resultados de cada ruta.

        const rutas = actuales.map(({
            rutaId,
            nombre,
            datos: actual
        }) => {

            const anterior =
                porId.get(rutaId) ?? null;

            if (
                periodos.comparacion &&
                !anterior
            ) {
                throw new Error(
                    'Falta el período anterior de la ruta'
                );
            }

            const variacion = compararRuta(
                actual,
                anterior,
                periodos
            );

            return {
                rutaId,
                nombre,
                actual,
                anterior,
                variacion
            };
        });

        return {
            periodos,
            rutas,
            ...clasificarRutas(rutas),
            distribucion: distribuirFinanzas(rutas)
        };

    }, pool);
}


module.exports = {
    obtenerRendimiento,
    compararRuta
};
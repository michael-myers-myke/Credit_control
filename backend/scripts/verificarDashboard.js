const {

    performance

} = require('node:perf_hooks');


const {

    calcularCaja

} = require('../src/models/cajaModel');


const {

    consultarBaseDashboard

} = require('../src/models/dashboardConsultas');


const {

    consolidarConCaja

} = require('../src/utils/dashboardCaja');


const {

    aCentavos: cent

} = require('../src/utils/dinero');


const {

    resolverPeriodo

} = require('../src/utils/dashboardPeriodos');


const {

    ejecutarTransaccion

} = require('../src/utils/transacciones');


// ==========================================
// CALCULAR SALDO HISTÓRICO DE CAJA
// ==========================================

function saldo(c) {

    return (

        cent(c.movimientos)

        + cent(c.cobrado_acum)

        - cent(c.prestado_acum)

        - cent(c.gastos_acum)

    );

}


// ==========================================
// VERIFICAR CONSISTENCIA DEL DASHBOARD
// ==========================================

async function verificar(

    db,

    usuario,

    filtro

) {


    const {

        desde,

        hasta

    } = filtro;


    // ======================================
    // OBTENER FECHA ANTERIOR AL PERIODO
    // ======================================

    const previo = new Date(

        Date.parse(desde) - 86400000

    )

        .toISOString()

        .slice(0, 10);


    // ======================================
    // MEDIR CONSULTA DEL DASHBOARD
    // ======================================

    const inicio = performance.now();


    const filas = await consultarBaseDashboard(

        db,

        usuario,

        filtro

    );


    const datos = consolidarConCaja(

        filas,

        filtro

    );


    const ms = Math.round(

        performance.now() - inicio

    );


    // ======================================
    // VALIDAR EXISTENCIA DE RUTAS
    // ======================================

    if (!filas.length) {

        throw new Error(

            'Sin rutas disponibles para verificar'

        );

    }


    // ======================================
    // PREPARAR RESULTADOS
    // ======================================

    let cierres = 0;

    const diferencias = [];


    // ======================================
    // VERIFICAR CADA RUTA
    // ======================================

    for (const {

        rutaId,

        resumen,

        caja

    } of datos.rutas) {


        // Consultar el saldo anterior al periodo.

        const a = await calcularCaja(

            rutaId,

            previo,

            db

        );


        // Consultar el saldo al finalizar
        // el periodo seleccionado.

        const b = await calcularCaja(

            rutaId,

            hasta,

            db

        );


        // ==================================
        // CALCULAR DIFERENCIAS ACUMULADAS
        // ==================================

        const cambio = campo =>

            cent(b[campo]) -

            cent(a[campo]);


        // ==================================
        // REGISTRAR INCONSISTENCIAS
        // ==================================

        const revisar = (

            campo,

            valor,

            esperado

        ) => {

            if (cent(valor) !== esperado) {

                diferencias.push({

                    rutaId,

                    campo

                });

            }

        };


        // ==================================
        // VALIDAR SALDO INICIAL
        // ==================================

        revisar(

            'saldoInicial',

            caja.saldoInicial,

            saldo(a)

        );


        // ==================================
        // VALIDAR SALDO FINAL
        // ==================================

        revisar(

            'saldoFinal',

            caja.saldoFinal,

            saldo(b)

        );


        // ==================================
        // VALIDAR RECAUDOS
        // ==================================

        revisar(

            'recaudado',

            resumen.recaudado,

            cambio('cobrado_acum')

        );


        // ==================================
        // VALIDAR DESEMBOLSOS
        // ==================================

        revisar(

            'desembolsado',

            resumen.desembolsado,

            cambio('prestado_acum')

        );


        // ==================================
        // VALIDAR GASTOS
        // ==================================

        revisar(

            'gastos',

            resumen.gastos,

            cambio('gastos_acum')

        );


        // ==================================
        // VALIDAR MOVIMIENTOS NETOS
        // ==================================

        revisar(

            'movimientosNetos',

            caja.movimientosNetos,

            cambio('movimientos')

        );


        // ==================================
        // VALIDAR CIERRE CONTABLE VIGENTE
        // ==================================

        if (caja.diferenciaCierre !== null) {

            cierres++;


            revisar(

                'cierre',

                caja.diferenciaCierre,

                0n

            );

        }

    }


    // ======================================
    // ANALIZAR RENDIMIENTO DE POSTGRESQL
    // ======================================

    const [fila] = await consultarBaseDashboard(

        {

            query: (sql, params) => db.query(

                'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' +

                sql,

                params

            )

        },

        usuario,

        filtro

    );


    const plan = fila['QUERY PLAN'][0];


    // ======================================
    // INFORME DE DIAGNÓSTICO
    // ======================================

    return {

        desde,

        hasta,

        rutas: filas.length,

        cierres,

        diferencias,

        consultaYCalculoMs: ms,

        ejecucionSqlMs: plan['Execution Time'],

        bloquesLeidos:

            plan.Plan['Shared Read Blocks'],

        bloquesTemporales:

            plan.Plan['Temp Written Blocks']

    };

}


// ==========================================
// EJECUTAR DESDE LA TERMINAL
// ==========================================

async function ejecutar() {


    const pool = require('../src/db/pool');


    try {


        // ==================================
        // ARGUMENTOS DE CONSOLA
        // ==================================

        const [

            id,

            desde,

            hasta,

            ruta

        ] = process.argv.slice(2);


        if (!/^[1-9]\d*$/.test(id)) {

            throw new Error(

                'Falta un ID de usuario válido'

            );

        }


        // ==================================
        // VALIDAR PERIODO
        // ==================================

        const { actual } = resolverPeriodo({

            periodo: 'personalizado',

            desde,

            hasta

        });


        const filtro = {

            ...actual,

            rutaId:

                ruta === undefined

                    ? null

                    : Number(ruta)

        };


        // ==================================
        // TRANSACCIÓN DE SOLO LECTURA
        // ==================================

        const informe = await ejecutarTransaccion(

            async db => {


                await db.query(

                    'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY'

                );


                // Evitar consultas individuales
                // excesivamente prolongadas.

                await db.query(

                    "SET LOCAL statement_timeout = '30s'"

                );


                // ==========================
                // CONSULTAR USUARIO ACTIVO
                // ==========================

                const { rows } = await db.query(

                    'SELECT id, rol FROM usuarios WHERE id = $1 AND activo = true',

                    [id]

                );


                if (!rows.length) {

                    throw new Error(

                        'Usuario no disponible'

                    );

                }


                // ==========================
                // EJECUTAR DIAGNÓSTICO
                // ==========================

                return verificar(

                    db,

                    rows[0],

                    filtro

                );

            },

            pool

        );


        // ==================================
        // MOSTRAR RESULTADOS
        // ==================================

        console.log(

            JSON.stringify(

                informe,

                null,

                2

            )

        );


        // Permitir detectar inconsistencias
        // desde procesos automatizados.

        if (informe.diferencias.length) {

            process.exitCode = 1;

        }


    } finally {


        // Liberar las conexiones utilizadas
        // por el script de diagnóstico.

        await pool.end();

    }

}


// ==========================================
// EJECUCIÓN DIRECTA
// ==========================================

if (require.main === module) {

    ejecutar().catch(error => {

        console.error(

            error.message

        );

        process.exitCode = 1;

    });

}


// ==========================================
// EXPORTACIONES PARA PRUEBAS
// ==========================================

module.exports = {

    verificar

};
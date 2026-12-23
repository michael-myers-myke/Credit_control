const {

    esFechaValida

} = require('../utils/fechas');


// ==========================================
// CONSULTA FINANCIERA DEL DASHBOARD
// ==========================================

const sql = `

    WITH permitidas AS (

        -- ==================================
        -- RUTAS AUTORIZADAS
        -- ==================================

        SELECT

            id,

            nombre

        FROM rutas

        WHERE

            (
                $1::int IS NULL
                OR cobrador_id = $1
            )

            AND

            (
                $2::int IS NULL
                OR id = $2
            )

    ),


    base AS (

        -- ==================================
        -- CRÉDITOS HASTA LA FECHA DE CORTE
        -- ==================================

        SELECT

            c.*

        FROM creditos c

        JOIN permitidas r

            ON r.id = c.ruta_id

        WHERE

            c.fecha_desembolso <= $4::date

    ),


    cuotas_por_credito AS (

        -- ==================================
        -- VALOR TOTAL DE CADA CRÉDITO
        -- ==================================

        SELECT

            q.credito_id,

            SUM(q.valor) AS total

        FROM cuotas q

        JOIN base c

            ON c.id = q.credito_id

        GROUP BY

            q.credito_id

    ),


    abonos AS (

        -- ==================================
        -- PAGOS HISTÓRICOS Y DEL PERIODO
        -- ==================================

        SELECT

            q.credito_id,


            -- Pagos anteriores al periodo.

            SUM(p.monto) FILTER (

                WHERE

                    p.fecha_pago < t.inicio

            ) AS previo,


            -- Pagos correspondientes
            -- al periodo seleccionado.

            SUM(p.monto) FILTER (

                WHERE

                    p.fecha_pago >= t.inicio

                    AND

                    p.fecha_pago < t.fin

            ) AS periodo


        FROM pagos p

        JOIN cuotas q

            ON q.id = p.cuota_id

        JOIN base c

            ON c.id = q.credito_id


        -- Límites temporales de Colombia.

        CROSS JOIN (

            SELECT

                $3::date::timestamp

                    AT TIME ZONE 'America/Bogota'

                AS inicio,


                ($4::date + 1)::timestamp

                    AT TIME ZONE 'America/Bogota'

                AS fin

        ) t


        GROUP BY

            q.credito_id

    ),


    filas AS (

        -- ==================================
        -- INFORMACIÓN FINANCIERA DEL CRÉDITO
        -- ==================================

        SELECT

            c.ruta_id,

            c.estado,


            jsonb_build_object(

                'creditoId',

                c.id,


                'rutaId',

                c.ruta_id,


                'estado',

                c.estado,


                'capital',

                c.monto::text,


                'totalCredito',

                q.total::text,


                'fechaDesembolso',

                to_char(

                    c.fecha_desembolso,

                    'YYYY-MM-DD'

                ),


                'tipoCancelacion',

                c.tipo_cancelacion,


                'tienePagos',

                a.credito_id IS NOT NULL,


                'pagadoAntes',

                COALESCE(

                    a.previo,

                    0

                )::text,


                'pagadoPeriodo',

                COALESCE(

                    a.periodo,

                    0

                )::text,


                -- Información de devolución
                -- vinculada al crédito.

                'devolucion',

                CASE

                    WHEN m.credito_id IS NOT NULL

                    THEN jsonb_build_object(

                        'credito_id',

                        m.credito_id,


                        'ruta_id',

                        m.ruta_id,


                        'tipo',

                        m.tipo,


                        'fecha',

                        to_char(

                            m.fecha,

                            'YYYY-MM-DD'

                        ),


                        'monto',

                        m.monto::text

                    )

                END

            ) AS dato


        FROM base c


        LEFT JOIN cuotas_por_credito q

            ON q.credito_id = c.id


        LEFT JOIN abonos a

            ON a.credito_id = c.id


        LEFT JOIN caja_movimientos m

            ON m.credito_id = c.id

            AND m.tipo = 'devolucion'

            AND c.estado = 'cancelado'

    ),


    gasto AS (

        -- ==================================
        -- GASTOS VIGENTES DEL PERIODO
        -- ==================================

        SELECT

            g.ruta_id,

            SUM(g.monto) AS total

        FROM gastos g

        JOIN permitidas r

            ON r.id = g.ruta_id

        WHERE

            g.estado = 'vigente'

            AND g.fecha BETWEEN

                $3::date AND $4::date

        GROUP BY

            g.ruta_id

    ),


    flujos AS (

        -- ==================================
        -- MOVIMIENTOS HISTÓRICOS DE CAJA
        -- ==================================

        SELECT

            ruta_id,

            fecha,

            tipo::text AS tipo,

            CASE

                WHEN tipo = 'retiro'

                    THEN -monto

                ELSE monto

            END AS valor

        FROM caja_movimientos

        WHERE fecha <= $4::date


        UNION ALL


        -- ==================================
        -- PAGOS RECIBIDOS
        -- ==================================

        SELECT

            ruta_id,

            (

                fecha_pago

                AT TIME ZONE 'America/Bogota'

            )::date,

            'pago',

            monto

        FROM pagos

        WHERE fecha_pago < (

            ($4::date + 1)::timestamp

            AT TIME ZONE 'America/Bogota'

        )


        UNION ALL


        -- ==================================
        -- DESEMBOLSOS DE CRÉDITOS
        -- ==================================

        -- Se excluyen los créditos anulados
        -- por error de registro.

        SELECT

            ruta_id,

            fecha_desembolso,

            'credito',

            -monto

        FROM base

        WHERE NOT (

            estado = 'cancelado'

            AND tipo_cancelacion

                IS NOT DISTINCT FROM 'error_registro'

        )


        UNION ALL


        -- ==================================
        -- GASTOS VIGENTES ACUMULADOS
        -- ==================================

        SELECT

            ruta_id,

            fecha,

            'gasto',

            -monto

        FROM gastos

        WHERE estado = 'vigente'

            AND fecha <= $4::date

    ),


    caja AS (

        -- ==================================
        -- CONSOLIDACIÓN DE CAJA POR RUTA
        -- ==================================

        SELECT

            r.id,


            jsonb_build_object(

                -- ==========================
                -- SALDO INICIAL
                -- ==========================

                -- Saldo acumulado antes
                -- del inicio del periodo.

                'saldoInicial',

                COALESCE(

                    SUM(v.valor) FILTER (

                        WHERE v.fecha < $3::date

                    ),

                    0

                )::text,


                -- ==========================
                -- SALDO FINAL
                -- ==========================

                -- Saldo acumulado hasta
                -- la fecha de corte.

                'saldoFinal',

                COALESCE(

                    SUM(v.valor),

                    0

                )::text,


                -- ==========================
                -- BASE INICIAL
                -- ==========================

                'baseInicial',

                COALESCE(

                    SUM(v.valor) FILTER (

                        WHERE v.fecha >= $3::date

                            AND v.tipo = 'base_inicial'

                    ),

                    0

                )::text,


                -- ==========================
                -- APORTES
                -- ==========================

                'aportes',

                COALESCE(

                    SUM(v.valor) FILTER (

                        WHERE v.fecha >= $3::date

                            AND v.tipo = 'aporte'

                    ),

                    0

                )::text,


                -- ==========================
                -- RETIROS
                -- ==========================

                -- Se presentan como importe
                -- positivo para el resumen.

                'retiros',

                COALESCE(

                    -SUM(v.valor) FILTER (

                        WHERE v.fecha >= $3::date

                            AND v.tipo = 'retiro'

                    ),

                    0

                )::text,


                -- ==========================
                -- CIERRE CONTABLE VIGENTE
                -- ==========================

                -- Se consulta exclusivamente
                -- el cierre vigente de la
                -- fecha final del periodo.

                'cierre',

                (

                    SELECT

                        d.caja_final::text

                    FROM cierres_dia d

                    WHERE d.ruta_id = r.id

                        AND d.fecha = $4::date

                        AND d.reabierto_en IS NULL

                )

            ) AS datos


        FROM permitidas r


        LEFT JOIN flujos v

            ON v.ruta_id = r.id


        GROUP BY

            r.id

    )


    -- ======================================
    -- RESULTADO CONSOLIDADO POR RUTA
    -- ======================================

    SELECT

        -- Información financiera de Caja.

        x.datos AS caja,


        -- Información de la ruta.

        r.id AS "rutaId",

        r.nombre,


        -- Gastos vigentes del periodo.

        COALESCE(

            g.total,

            0

        )::text AS gastos,


        -- ==================================
        -- CRÉDITOS SIN ANULACIÓN
        -- ==================================

        COALESCE(

            jsonb_agg(f.dato) FILTER (

                WHERE f.estado <> 'cancelado'

            ),

            '[]'

        ) AS creditos,


        -- ==================================
        -- CRÉDITOS ANULADOS
        -- ==================================

        COALESCE(

            jsonb_agg(f.dato) FILTER (

                WHERE f.estado = 'cancelado'

            ),

            '[]'

        ) AS anulados


    FROM permitidas r


    -- Información consolidada de Caja.

    JOIN caja x

        ON x.id = r.id


    -- Créditos y anulaciones de la ruta.

    LEFT JOIN filas f

        ON f.ruta_id = r.id


    -- Gastos de la ruta.

    LEFT JOIN gasto g

        ON g.ruta_id = r.id


    GROUP BY

        r.id,

        r.nombre,

        g.total,

        x.datos


    ORDER BY

        r.id

`;


// ==========================================
// VALIDAR IDENTIFICADORES
// ==========================================

const idValido = n =>

    Number.isInteger(n) &&

    n > 0 &&

    n <= 2147483647;


// ==========================================
// CONSULTAR BASE FINANCIERA DEL DASHBOARD
// ==========================================

async function consultarBaseDashboard(

    db,

    usuario,

    {

        desde,

        hasta,

        rutaId = null

    }

) {


    // ======================================
    // VALIDAR USUARIO
    // ======================================

    if (

        !idValido(usuario?.id) ||

        !['admin', 'cobrador'].includes(

            usuario.rol

        )

    ) {

        throw new Error(
            'Usuario no autorizado'
        );

    }


    // ======================================
    // VALIDAR RUTA
    // ======================================

    if (

        rutaId !== null &&

        !idValido(rutaId)

    ) {

        throw new RangeError(
            'Ruta inválida'
        );

    }


    // ======================================
    // VALIDAR PERIODO
    // ======================================

    if (

        !esFechaValida(desde) ||

        !esFechaValida(hasta) ||

        desde > hasta

    ) {

        throw new RangeError(
            'Periodo inválido'
        );

    }


    // ======================================
    // DETERMINAR ALCANCE DEL USUARIO
    // ======================================

    // El administrador puede consultar
    // todas las rutas.

    // El cobrador únicamente puede consultar
    // las rutas que tiene asignadas.

    const cobrador =

        usuario.rol === 'admin'

            ? null

            : usuario.id;


    // ======================================
    // EJECUTAR CONSULTA PARAMETRIZADA
    // ======================================

    const { rows } = await db.query(

        sql,

        [

            cobrador,

            rutaId,

            desde,

            hasta

        ]

    );


    return rows;

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    consultarBaseDashboard

};
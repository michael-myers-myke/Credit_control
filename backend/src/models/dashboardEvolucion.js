const {

    aCentavos,

    aTexto

} = require('../utils/dinero');


// ==========================================
// CONSULTA DE EVOLUCIÓN FINANCIERA
// ==========================================

const sql = `

    WITH rutas_visibles AS (

        -- ==================================
        -- RUTAS AUTORIZADAS
        -- ==================================

        SELECT id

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


    abonos AS (

        -- ==================================
        -- PAGOS DIARIOS POR CRÉDITO
        -- ==================================

        SELECT

            c.id,

            c.monto AS capital,


            (
                p.fecha_pago
                AT TIME ZONE 'America/Bogota'
            )::date AS dia,


            SUM(p.monto) AS cobrado


        FROM rutas_visibles r


        JOIN creditos c

            ON c.ruta_id = r.id


        JOIN cuotas q

            ON q.credito_id = c.id


        JOIN pagos p

            ON p.cuota_id = q.id


        WHERE

            c.estado <> 'cancelado'

            AND c.fecha_desembolso <= $4::date

            AND p.fecha_pago < (

                ($4::date + 1)::timestamp

                AT TIME ZONE 'America/Bogota'

            )


        GROUP BY

            c.id,

            c.monto,

            dia

    ),


    acumulados AS (

        -- ==================================
        -- PAGOS ACUMULADOS POR CRÉDITO
        -- ==================================

        SELECT

            *,

            SUM(cobrado) OVER (

                PARTITION BY id

                ORDER BY dia

                ROWS UNBOUNDED PRECEDING

            ) AS pagado

        FROM abonos

    ),


    pagos_dia AS (

        -- ==================================
        -- DISTRIBUCIÓN CAPITAL PRIMERO
        -- ==================================

        SELECT

            dia,

            SUM(cobrado) AS cobrado,


            -- Diferencia entre los intereses
            -- acumulados al finalizar el día
            -- y los existentes antes del día.

            SUM(

                GREATEST(

                    pagado - capital,

                    0

                )

                -

                GREATEST(

                    pagado - cobrado - capital,

                    0

                )

            ) AS intereses


        FROM acumulados


        -- Filtrar el periodo después de
        -- calcular los pagos históricos.

        WHERE dia >= $3::date


        GROUP BY dia

    ),


    gastos_dia AS (

        -- ==================================
        -- GASTOS VIGENTES POR DÍA
        -- ==================================

        SELECT

            g.fecha AS dia,

            SUM(g.monto) AS gastos


        FROM gastos g


        JOIN rutas_visibles r

            ON r.id = g.ruta_id


        WHERE

            g.estado = 'vigente'

            AND g.fecha BETWEEN

                $3::date AND $4::date


        GROUP BY g.fecha

    ),


    calendario AS (

        -- ==================================
        -- GENERAR TODOS LOS DÍAS DEL PERIODO
        -- ==================================

        SELECT

            $3::date + n AS dia

        FROM generate_series(

            0,

            $4::date - $3::date

        ) AS s(n)

    )


    -- ======================================
    -- RESULTADO DE LA SERIE FINANCIERA
    -- ======================================

    SELECT

        to_char(

            d.dia,

            'YYYY-MM-DD'

        ) AS fecha,


        COALESCE(

            p.cobrado,

            0

        )::text AS recaudado,


        COALESCE(

            p.intereses,

            0

        )::text AS intereses,


        COALESCE(

            g.gastos,

            0

        )::text AS gastos


    FROM calendario d


    LEFT JOIN pagos_dia p

        USING (dia)


    LEFT JOIN gastos_dia g

        USING (dia)


    -- Evitar generar una serie ficticia
    -- para usuarios sin rutas autorizadas.

    WHERE EXISTS (

        SELECT 1

        FROM rutas_visibles

    )


    ORDER BY d.dia

`;


// ==========================================
// CONSULTAR SERIE FINANCIERA DIARIA
// ==========================================

async function serieDiaria(

    db,

    usuario,

    rutaId,

    {

        desde,

        hasta

    }

) {


    // ======================================
    // VERIFICAR ROL
    // ======================================

    const admin = usuario.rol === 'admin';


    if (

        !admin &&

        (

            usuario.rol !== 'cobrador' ||

            !Number.isInteger(usuario.id) ||

            usuario.id <= 0

        )

    ) {

        throw new Error(

            'Usuario no autorizado'

        );

    }


    // ======================================
    // EJECUTAR CONSULTA
    // ======================================

    const { rows } = await db.query(

        sql,

        [

            admin ? null : usuario.id,

            rutaId,

            desde,

            hasta

        ]

    );


    // ======================================
    // CONSTRUIR PUNTOS DE LA GRÁFICA
    // ======================================

    return rows.map(f => {


        const cobrado = aCentavos(

            f.recaudado

        );


        const gastos = aCentavos(

            f.gastos

        );


        // Información operativa visible
        // para ambos perfiles.

        const punto = {

            fecha: f.fecha,

            recaudado: aTexto(cobrado),

            gastos: aTexto(gastos)

        };


        // Restringir información financiera
        // para el cobrador.

        if (!admin) {

            return punto;

        }


        // ==================================
        // INDICADORES DEL ADMINISTRADOR
        // ==================================

        const intereses = aCentavos(

            f.intereses

        );


        return {

            ...punto,


            capitalRecuperado: aTexto(

                cobrado - intereses

            ),


            interesesRecaudados: aTexto(

                intereses

            ),


            resultadoOperativo: aTexto(

                intereses - gastos

            )

        };

    });

}


// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {

    serieDiaria

};
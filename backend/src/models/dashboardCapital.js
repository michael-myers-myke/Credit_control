const { esFechaValida } = require('../utils/fechas');

const {
    aCentavos,
    aTexto
} = require('../utils/dinero');


const sql = `
WITH visibles AS (

    SELECT id
    FROM rutas
    WHERE $1::int IS NULL OR id = $1

),

base AS (

    SELECT
        c.id,
        c.ruta_id,
        c.monto,

        GREATEST(
            c.fecha_desembolso,
            $2::date
        ) AS inicio,

        LEAST(
            m.fecha,
            $3::date + 1
        ) AS fin

    FROM creditos c

    JOIN visibles r
        ON r.id = c.ruta_id

    LEFT JOIN caja_movimientos m
        ON m.credito_id = c.id
        AND m.tipo = 'devolucion'
        AND c.estado = 'cancelado'
        AND c.tipo_cancelacion = 'devolucion_completa'

    WHERE c.fecha_desembolso <= $3::date

        AND c.tipo_cancelacion
            IS DISTINCT FROM 'error_registro'

),

eventos AS (

    SELECT
        id,
        inicio AS dia,
        0::numeric AS abono
    FROM base

    UNION ALL

    SELECT
        b.id,

        GREATEST(
            b.inicio,
            (p.fecha_pago AT TIME ZONE 'America/Bogota')::date
        ),

        p.monto

    FROM base b

    JOIN cuotas q
        ON q.credito_id = b.id

    JOIN pagos p
        ON p.cuota_id = q.id

    WHERE p.fecha_pago < (
        b.fin::timestamp AT TIME ZONE 'America/Bogota'
    )

),

tramos AS (

    SELECT
        id,
        dia,

        LEAD(dia) OVER w AS siguiente,

        SUM(SUM(abono)) OVER w AS pagado

    FROM eventos

    GROUP BY id, dia

    WINDOW w AS (
        PARTITION BY id
        ORDER BY dia
    )

),

totales AS (

    SELECT
        b.ruta_id,

        SUM(
            GREATEST(
                b.monto - t.pagado,
                0
            )
            *
            (
                COALESCE(t.siguiente, b.fin) - t.dia
            )
        ) AS capital

    FROM base b

    JOIN tramos t
        ON t.id = b.id

    WHERE t.dia < b.fin

    GROUP BY b.ruta_id

)

SELECT
    r.id AS "rutaId",

    COALESCE(
        t.capital,
        0
    )::text AS capital

FROM visibles r

LEFT JOIN totales t
    ON t.ruta_id = r.id

ORDER BY r.id
`;


/**
 * Consulta la suma de los saldos diarios
 * de capital pendiente por ruta.
 */
async function consultarCapitalDias(
    db,
    usuario,
    {
        desde,
        hasta,
        rutaId = null
    }
) {

    if (usuario?.rol !== 'admin') {
        throw new Error(
            'Usuario no autorizado'
        );
    }

    if (
        !esFechaValida(desde) ||
        !esFechaValida(hasta) ||
        desde > hasta
    ) {
        throw new RangeError(
            'Período inválido'
        );
    }

    if (
        rutaId !== null &&
        (
            !Number.isSafeInteger(rutaId) ||
            rutaId <= 0
        )
    ) {
        throw new RangeError(
            'Ruta inválida'
        );
    }

    const { rows } = await db.query(
        sql,
        [
            rutaId,
            desde,
            hasta
        ]
    );

    return rows.map(f => ({

        rutaId: f.rutaId,

        capitalDias: aTexto(
            aCentavos(f.capital)
        )

    }));
}


module.exports = {
    consultarCapitalDias
};
const {
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');

const {
    ErrorNegocio
} = require('../utils/errores');

const {
    resumirAnulaciones
} = require('../utils/dashboardAnulaciones');


const sql = `
WITH visibles AS (

    SELECT
        id,
        nombre

    FROM rutas

    WHERE (
        $1::int IS NULL
        OR cobrador_id = $1
    )

    AND (
        $2::int IS NULL
        OR id = $2
    )

),

base AS (

    SELECT c.*

    FROM creditos c

    JOIN visibles r
        ON r.id = c.ruta_id

    WHERE c.fecha_desembolso <= $3::date

),

saldos AS (

    SELECT

        q.credito_id,

        q.id,

        q.fecha_vencimiento,

        q.valor,

        COUNT(p.cuota_id) > 0 AS pagos,

        COALESCE(

            SUM(p.monto) FILTER (

                WHERE p.fecha_pago < (

                    ($3::date + 1)::timestamp
                    AT TIME ZONE 'America/Bogota'

                )
            ),

            0

        ) AS abonado

    FROM cuotas q

    JOIN base b
        ON b.id = q.credito_id

    LEFT JOIN pagos p
        ON p.cuota_id = q.id

    GROUP BY

        q.credito_id,

        q.id,

        q.fecha_vencimiento,

        q.valor

),

planes AS (

    SELECT

        credito_id,

        BOOL_OR(pagos) AS pagos,

        jsonb_agg(

            jsonb_build_object(

                'cuotaId',
                id,

                'valor',
                valor::text,

                'fechaVencimiento',
                to_char(
                    fecha_vencimiento,
                    'YYYY-MM-DD'
                ),

                'pagadoAlCorte',
                abonado::text

            )

            ORDER BY id

        ) AS cuotas

    FROM saldos

    GROUP BY credito_id

)

SELECT

    r.id AS "rutaId",

    r.nombre,

    b.id AS "creditoId",

    b.monto::text AS capital,

    b.estado,

    b.tipo_cancelacion AS "tipoCancelacion",

    to_char(
        b.fecha_desembolso,
        'YYYY-MM-DD'
    ) AS "fechaDesembolso",

    COALESCE(
        p.pagos,
        false
    ) AS "tienePagos",

    p.cuotas,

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

    END AS devolucion

FROM visibles r

LEFT JOIN base b
    ON b.ruta_id = r.id

LEFT JOIN planes p
    ON p.credito_id = b.id

LEFT JOIN caja_movimientos m
    ON m.credito_id = b.id
    AND m.tipo = 'devolucion'

ORDER BY
    r.id,
    b.id
`;


/**
 * Consulta la información histórica de cartera
 * de las rutas autorizadas para el usuario.
 */
async function consultarCarteraAlCorte(
    db,
    usuario,
    {
        corte,
        rutaId = null
    }
) {

    // Validar usuario y rol.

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


    // Validar fecha de corte.

    if (
        !esFechaValida(corte) ||
        corte > hoyColombia()
    ) {

        throw new ErrorNegocio(
            'Corte inválido',
            400
        );
    }


    // Validar identificador de ruta.

    if (
        rutaId !== null &&
        (
            !Number.isInteger(rutaId) ||
            rutaId < 1 ||
            rutaId > 2147483647
        )
    ) {

        throw new ErrorNegocio(
            'Ruta inválida',
            400
        );
    }


    // Determinar las rutas visibles.

    const cobrador = usuario.rol === 'admin'
        ? null
        : usuario.id;


    // Ejecutar consulta parametrizada.

    const { rows } = await db.query(
        sql,
        [
            cobrador,
            rutaId,
            corte
        ]
    );


    if (
        rutaId !== null &&
        !rows.length
    ) {

        throw new ErrorNegocio(
            'Ruta no disponible',
            404
        );
    }


    const rutas = new Map();

    const vistos = new Set();


    for (const fila of rows) {

        const {
            rutaId,
            nombre,
            creditoId,
            capital,
            cuotas
        } = fila;


        // Inicializar cada ruta una sola vez.

        if (!rutas.has(rutaId)) {

            rutas.set(rutaId, {
                rutaId,
                nombre,
                creditos: []
            });
        }


        // Conservar rutas sin créditos.

        if (creditoId === null) {
            continue;
        }


        // Evitar duplicidades.

        if (vistos.has(creditoId)) {

            throw new Error(
                'Crédito o devolución duplicada'
            );
        }

        vistos.add(creditoId);


        // Aplicar las reglas históricas de anulación.

        if (fila.estado === 'cancelado') {

            resumirAnulaciones(
                [fila],
                corte,
                corte
            );


            if (
                fila.tipoCancelacion === 'error_registro' ||
                fila.devolucion.fecha <= corte
            ) {

                continue;
            }

        } else if (fila.devolucion) {

            throw new Error(
                'Devolución en crédito sin cancelar'
            );
        }


        // Incorporar el crédito a su ruta.

        rutas.get(rutaId).creditos.push({

            rutaId,

            creditoId,

            capital,

            cuotas
        });
    }


    return [...rutas.values()];
}


module.exports = {
    consultarCarteraAlCorte
};
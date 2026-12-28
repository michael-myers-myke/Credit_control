
const pool = require('../db/pool');

const { ErrorNegocio } = require('../utils/errores');

const {
    obtenerRutaParaActualizar
} = require('./rutasModel');

const {
    obtenerUsuarioParaActualizar
} = require('./userModel');

const {
    existenCierresDesdeFecha
} = require('./cierresModel');

const {
    obtenerSaldoMinimoDesdeFecha
} = require('./cajaModel');

const {
    validarMontoPositivo,
    aCentavos,
    aTexto
} = require('../utils/dinero');

const {
    esFechaValida,
    hoyColombia
} = require('../utils/fechas');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');


const {
    validarClaveIdempotencia
} = require('../utils/idempotencia');

const {
    calcularCuotas
} = require('../utils/calcularCuotas');



const validarUsuarioParaCredito = async (
    usuarioId,
    client
) => {

    const usuario =
        await obtenerUsuarioParaActualizar(
            usuarioId,
            client
        );

    if (!usuario || !usuario.activo) {

        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );

    }

    if (!['admin', 'cobrador'].includes(usuario.rol)) {

        throw new ErrorNegocio(
            'No tienes permisos para crear créditos',
            403
        );

    }

    return usuario;

};



// Validar y bloquear contexto del crédito
const validarRutaParaCredito = async (
    datos,
    client,
    usuario
) => {

    const {
        rutaId,
        clienteId
    } = datos;

    // Bloquear ruta
    const ruta = await obtenerRutaParaActualizar(
        rutaId,
        client
    );

    if (!ruta) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    // Verificar asignación actual
    if (
        usuario.rol === 'cobrador' &&
        ruta.cobrador_id !== usuario.id
    ) {
        throw new ErrorNegocio(
            'No tienes permisos sobre esta ruta',
            403
        );
    }

    if (!ruta.activa) {
        throw new ErrorNegocio(
            'No puedes registrar créditos en una ruta inactiva',
            409
        );
    }

    // Bloquear cliente
    const result = await client.query(
        `SELECT id, ruta_id, activo
         FROM clientes
         WHERE id = $1
         FOR UPDATE`,
        [clienteId]
    );

    const cliente = result.rows[0];

    if (!cliente) {
        throw new ErrorNegocio(
            'Cliente no encontrado',
            404
        );
    }

    if (cliente.activo === false) {
        throw new ErrorNegocio('El cliente está deshabilitado', 409);
    }

    if (cliente.ruta_id !== ruta.id) {
        throw new ErrorNegocio(
            'La ruta del cliente cambió. Intenta nuevamente',
            409
        );
    }

};



const obtenerCreditoPorIdempotencia = async (
    usuarioId,
    idempotencyKey,
    client
) => {

    const result = await client.query(

        `SELECT
            id,
            cliente_id,
            ruta_id,
            usuario_id,
            monto::text AS monto,
            tasa_interes::text AS tasa_interes,
            num_cuotas,
            periodicidad,
            TO_CHAR(
                fecha_desembolso,
                'YYYY-MM-DD'
            ) AS fecha_desembolso,
            estado

        FROM creditos

        WHERE usuario_id = $1
          AND idempotency_key = $2`,

        [
            usuarioId,
            idempotencyKey
        ]

    );

    return result.rows[0] ?? null;

};



// Comparar los datos originales de la operación
const compararDatosIdempotencia = (credito, datos) => {

    const coincide =
        credito.cliente_id === datos.clienteId &&
        aCentavos(credito.monto) === aCentavos(datos.monto) &&
        aCentavos(credito.tasa_interes) === aCentavos(datos.tasaInteres) &&
        credito.num_cuotas === datos.numCuotas &&
        credito.periodicidad === datos.periodicidad &&
        credito.fecha_desembolso === datos.fechaDesembolso;

    if (!coincide) {
        throw new ErrorNegocio(
            'La clave de idempotencia ya fue utilizada con datos diferentes',
            409
        );
    }

};


// Recuperar una operación existente
const recuperarCreditoIdempotente = async (
    existente,
    datos,
    usuario,
    client
) => {

    const ruta = await obtenerRutaParaActualizar(
        existente.ruta_id,
        client
    );

    if (
        !ruta ||
        (
            usuario.rol === 'cobrador' &&
            ruta.cobrador_id !== usuario.id
        )
    ) {
        throw new ErrorNegocio(
            'Crédito no encontrado',
            404
        );
    }

    // Consultar nuevamente después de bloquear la ruta
    const credito = await obtenerCreditoPorIdempotencia(
        usuario.id,
        datos.idempotencyKey,
        client
    );

    if (!credito) {
        throw new ErrorNegocio(
            'Crédito no encontrado',
            404
        );
    }

    compararDatosIdempotencia(credito, datos);

    const cuotasResult = await client.query(
        `SELECT *
         FROM cuotas
         WHERE credito_id = $1
         ORDER BY numero_cuota`,
        [credito.id]
    );

    return {
        credito: {
            ...credito,
            cuotas: cuotasResult.rows
        },
        reutilizado: true
    };

};


// Crear crédito y cuotas

// Crear crédito y cuotas con idempotencia
const crearCredito = async (datos) => {

    const {
        clienteId,
        usuarioId,
        monto,
        tasaInteres,
        numCuotas,
        periodicidad,
        fechaDesembolso
    } = datos;

    // Validar y normalizar clave de idempotencia
    const idempotencyKey = validarClaveIdempotencia(
        datos.idempotencyKey
    );

    return ejecutarTransaccion(async (client) => {

        // 1. Bloquear y validar usuario
        const usuario = await validarUsuarioParaCredito(
            usuarioId,
            client
        );

        // 2. Buscar una operación previamente registrada
        const existente = await obtenerCreditoPorIdempotencia(
            usuarioId,
            idempotencyKey,
            client
        );

        // 3. Recuperar operación existente
        if (existente) {

            return recuperarCreditoIdempotente(
                existente,
                {
                    ...datos,
                    idempotencyKey
                },
                usuario,
                client
            );

        }

        // 4. Consultar la ruta actual del cliente
        const clienteResult = await client.query(
            `SELECT id, ruta_id
             FROM clientes
             WHERE id = $1`,
            [clienteId]
        );

        const cliente = clienteResult.rows[0];

        if (!cliente) {
            throw new ErrorNegocio(
                'Cliente no encontrado',
                404
            );
        }

        const rutaId = cliente.ruta_id;

        // 5. Validar y bloquear ruta y cliente
        await validarRutaParaCredito(
            {
                ...datos,
                rutaId
            },
            client,
            usuario
        );

        const fechaOperacion = hoyColombia();

        // 6. Validar fecha de desembolso
        if (
            typeof fechaDesembolso !== 'string' ||
            !esFechaValida(fechaDesembolso)
        ) {
            throw new ErrorNegocio(
                'La fecha de desembolso no es válida',
                400
            );
        }

        // Impedir desembolsos futuros
        if (fechaDesembolso > fechaOperacion) {
            throw new ErrorNegocio(
                'No puedes registrar desembolsos con fecha futura',
                400
            );
        }

        // 7. Proteger cierres contables vigentes
        if (await existenCierresDesdeFecha(
            rutaId,
            fechaDesembolso,
            client
        )) {
            throw new ErrorNegocio(
                'El desembolso afecta cierres contables vigentes',
                409
            );
        }

        // 8. Validar monto
        const montoCentavos =
            validarMontoPositivo(monto);

        // 9. RF-05: Obtener saldo mínimo histórico
        const saldoMinimo =
            await obtenerSaldoMinimoDesdeFecha(
                rutaId,
                fechaDesembolso,
                fechaOperacion,
                client
            );

        const saldoMinimoCentavos =
            aCentavos(saldoMinimo);

        if (montoCentavos > saldoMinimoCentavos) {
            throw new ErrorNegocio(
                'Saldo insuficiente para realizar el desembolso en las fechas afectadas. Revisa en Caja los fondos de la ruta desde el desembolso.',
                409,
                'SALDO_CREDITO_INSUFICIENTE'
            );
        }

        // 10. Calcular cuotas con precisión monetaria
        const cuotas = calcularCuotas({
            monto: aTexto(montoCentavos),
            tasaInteres,
            numCuotas,
            periodicidad,
            fechaDesembolso
        });

        // 11. Registrar crédito y clave de idempotencia
        const creditoResult = await client.query(
            `INSERT INTO creditos
            (
                cliente_id,
                ruta_id,
                usuario_id,
                monto,
                tasa_interes,
                num_cuotas,
                periodicidad,
                fecha_desembolso,
                estado,
                idempotency_key
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, 'activo', $9
            )
            RETURNING
                id,
                cliente_id,
                ruta_id,
                usuario_id,
                monto::text AS monto,
                tasa_interes::text AS tasa_interes,
                num_cuotas,
                periodicidad,
                TO_CHAR(
                    fecha_desembolso,
                    'YYYY-MM-DD'
                ) AS fecha_desembolso,
                estado`,
            [
                clienteId,
                rutaId,
                usuarioId,
                aTexto(montoCentavos),
                tasaInteres,
                numCuotas,
                periodicidad,
                fechaDesembolso,
                idempotencyKey
            ]
        );

        const credito = creditoResult.rows[0];

        if (!credito) {
            throw new ErrorNegocio(
                'No fue posible registrar el crédito',
                409
            );
        }

        const cuotasGuardadas = [];

        // 12. Registrar cuotas dentro de la misma transacción
        for (const cuota of cuotas) {

            const cuotaResult = await client.query(
                `INSERT INTO cuotas
                (
                    credito_id,
                    numero_cuota,
                    fecha_vencimiento,
                    valor,
                    estado
                )
                VALUES (
                    $1, $2, $3, $4, 'pendiente'
                )
                RETURNING *`,
                [
                    credito.id,
                    cuota.numero,
                    cuota.fechaVencimiento,
                    cuota.valor
                ]
            );

            const cuotaGuardada =
                cuotaResult.rows[0];

            if (!cuotaGuardada) {
                throw new ErrorNegocio(
                    'No fue posible registrar una cuota',
                    409
                );
            }

            cuotasGuardadas.push(cuotaGuardada);

        }

        // 13. Retornar resultado de una nueva operación
        return {
            credito: {
                ...credito,
                cuotas: cuotasGuardadas
            },
            reutilizado: false
        };

    });

};




// Verificar una operación registrada sin modificar datos
const verificarOperacionCredito = async ({
    usuarioId,
    idempotencyKey
}) => {

    const clave = validarClaveIdempotencia(
        idempotencyKey
    );

    // Serializar la consulta con el registro del mismo usuario.
    return ejecutarTransaccion(async client => {
        const usuario = await validarUsuarioParaCredito(usuarioId, client);
        const credito = await obtenerCreditoPorIdempotencia(usuarioId, clave, client);
        if (!credito) return { estado: 'no_registrada' };

        if (usuario.rol !== 'admin') {
            const acceso = await client.query(
                'SELECT 1 FROM rutas WHERE id = $1 AND cobrador_id = $2',
                [credito.ruta_id, usuarioId]
            );
            if (!acceso.rowCount) return { estado: 'no_verificable' };
        }

        const { id, cliente_id, monto, tasa_interes, num_cuotas, periodicidad, fecha_desembolso } = credito;
        return {
            estado: 'registrada',
            credito: { id, cliente_id, monto, tasa_interes, num_cuotas, periodicidad, fecha_desembolso }
        };
    });

};




// Columnas compartidas para las consultas de lectura
const COLUMNAS_LECTURA = `
    cr.id,
    cr.cliente_id,
    cl.nombre AS cliente,
    cl.documento,
    cr.ruta_id,
    r.nombre AS ruta,
    r.activa AS ruta_activa,
    ci.id AS ciudad_id,
    ci.nombre AS ciudad,
    cr.monto::text AS monto,
    cr.tasa_interes::text AS tasa_interes,
    cr.num_cuotas,
    cr.periodicidad,
    TO_CHAR(
        cr.fecha_desembolso,
        'YYYY-MM-DD'
    ) AS fecha_desembolso,
    cr.estado,
    cr.cancelado_por,
    cr.cancelado_en,
    cr.motivo_cancelacion,
    cr.tipo_cancelacion,

    resumen.total_credito::text AS total_credito,

    (
        resumen.total_credito - cr.monto
    )::text AS total_intereses,

    resumen.total_pagado::text AS total_pagado,

    resumen.saldo_pendiente::text AS saldo_pendiente,

    resumen.cuotas_pagadas,

    resumen.cuotas_pendientes,

    resumen.cuotas_en_mora,

    resumen.tiene_pagos,

    CASE
        WHEN cr.estado = 'cancelado'
            THEN 'cancelado'

        WHEN resumen.total_cuotas = 0
            THEN cr.estado

        WHEN resumen.saldo_pendiente = 0
            THEN 'pagado'

        WHEN resumen.cuotas_en_mora > 0
            THEN 'mora'

        ELSE 'activo'
    END AS estado_consulta
`;


// Relaciones y agregados financieros
const RELACIONES_LECTURA = `
    FROM creditos cr

    JOIN clientes cl
        ON cl.id = cr.cliente_id

    JOIN rutas r
        ON r.id = cr.ruta_id

    JOIN ciudades ci
        ON ci.id = r.id_ciudad

    CROSS JOIN LATERAL (

        SELECT
            COUNT(*)::integer AS total_cuotas,

            COALESCE(
                SUM(q.valor), 0
            ) AS total_credito,

            COALESCE(
                SUM(q.total_pagado), 0
            ) AS total_pagado,

            COALESCE(
                SUM(q.saldo_pendiente), 0
            ) AS saldo_pendiente,

            COUNT(*) FILTER (
                WHERE q.estado_consulta = 'pagada'
            )::integer AS cuotas_pagadas,

            COUNT(*) FILTER (
                WHERE q.saldo_pendiente > 0
            )::integer AS cuotas_pendientes,

            COUNT(*) FILTER (
                WHERE q.estado_consulta = 'mora'
            )::integer AS cuotas_en_mora,

            COALESCE(
                BOOL_OR(q.tiene_pagos), FALSE
            ) AS tiene_pagos,

            COALESCE(
                JSON_AGG(
                    JSON_BUILD_OBJECT(
                        'id', q.id,
                        'numero_cuota', q.numero_cuota,
                        'fecha_vencimiento',
                            TO_CHAR(
                                q.fecha_vencimiento,
                                'YYYY-MM-DD'
                            ),
                        'valor', q.valor::text,
                        'estado', q.estado,
                        'estado_consulta',
                            q.estado_consulta,
                        'total_pagado',
                            q.total_pagado::text,
                        'saldo_pendiente',
                            q.saldo_pendiente::text
                    )
                    ORDER BY q.numero_cuota
                ),
                '[]'::json
            ) AS cuotas

        FROM (

            SELECT
                c.id,
                c.numero_cuota,
                c.fecha_vencimiento,
                c.valor,
                c.estado,

                pagos.total_pagado,
                pagos.tiene_pagos,

                CASE
                    WHEN cr.estado = 'cancelado'
                        THEN 0::numeric

                    ELSE GREATEST(
                        c.valor - pagos.total_pagado,
                        0::numeric
                    )
                END AS saldo_pendiente,

                CASE
                    WHEN pagos.total_pagado >= c.valor
                        THEN 'pagada'

                    WHEN cr.estado = 'cancelado'
                        THEN 'no_exigible'

                    WHEN c.fecha_vencimiento <
                        (
                            CURRENT_TIMESTAMP
                            AT TIME ZONE 'America/Bogota'
                        )::date
                        THEN 'mora'

                    ELSE 'pendiente'
                END AS estado_consulta

            FROM cuotas c

            CROSS JOIN LATERAL (

                SELECT
                    COALESCE(
                        SUM(p.monto), 0
                    ) AS total_pagado,

                    COUNT(*) > 0 AS tiene_pagos

                FROM pagos p

                WHERE p.cuota_id = c.id

            ) pagos

            WHERE c.credito_id = cr.id

        ) q

    ) resumen
`;


// Columnas adicionales para el detalle
const COLUMNAS_DETALLE = `
    cr.usuario_id,
    cr.creado_en,
    cr.actualizado_en,
    resumen.cuotas
`;


// ADMIN: listar todos los créditos
const listarCreditos = async () => {

    const result = await pool.query(`
        SELECT ${COLUMNAS_LECTURA}

        ${RELACIONES_LECTURA}

        ORDER BY cr.id DESC
    `);

    return result.rows;

};


// COBRADOR: créditos de sus rutas
const listarCreditosPorCobrador = async (
    cobradorId
) => {

    const result = await pool.query(`
        SELECT ${COLUMNAS_LECTURA}

        ${RELACIONES_LECTURA}

        WHERE r.cobrador_id = $1

        ORDER BY cr.id DESC
    `, [cobradorId]);

    return result.rows;

};


// ADMIN: obtener crédito por ID
const obtenerCreditoPorId = async (id) => {

    const result = await pool.query(`
        SELECT
            ${COLUMNAS_LECTURA},
            ${COLUMNAS_DETALLE}

        ${RELACIONES_LECTURA}

        WHERE cr.id = $1
    `, [id]);

    return result.rows[0];

};


// COBRADOR: obtener crédito de sus rutas
const obtenerCreditoPorIdYCobrador = async (
    id,
    cobradorId
) => {

    const result = await pool.query(`
        SELECT
            ${COLUMNAS_LECTURA},
            ${COLUMNAS_DETALLE}

        ${RELACIONES_LECTURA}

        WHERE cr.id = $1
          AND r.cobrador_id = $2
    `, [id, cobradorId]);

    return result.rows[0];

};

//Listar Cuotas
const listarCuotasPorCredito = async (
    creditoId
) => {

    const result = await pool.query(
        `SELECT
            id,
            numero_cuota,
            fecha_vencimiento,
            valor,
            estado
         FROM cuotas
         WHERE credito_id = $1
         ORDER BY numero_cuota`,
        [creditoId]
    );

    return result.rows;

};


// Verificar créditos pendientes de una ruta
const tieneCreditosPendientes = async (
    rutaId,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM creditos
            WHERE ruta_id = $1
              AND estado IN ('activo', 'mora')
        ) AS tiene_creditos_pendientes`,
        [rutaId]
    );

    return result.rows[0].tiene_creditos_pendientes;

};


// Obtener ruta histórica del crédito
const obtenerRutaDeCredito = async (
    creditoId,
    client = pool
) => {

    const result = await client.query(
        `SELECT id, ruta_id
         FROM creditos
         WHERE id = $1`,
        [creditoId]
    );

    return result.rows[0];

};


// Obtener y bloquear crédito
const obtenerCreditoParaActualizar = async (
    creditoId,
    client
) => {

    const result = await client.query(
        `SELECT
            id,
            cliente_id,
            ruta_id,
            usuario_id,
            monto,
            estado,
            TO_CHAR(
                fecha_desembolso,
                'YYYY-MM-DD'
            ) AS fecha_desembolso,
            cancelado_por,
            cancelado_en,
            motivo_cancelacion,
            tipo_cancelacion
         FROM creditos
         WHERE id = $1
         FOR UPDATE`,
        [creditoId]
    );

    return result.rows[0];

};


// Verificar pagos asociados
const tienePagosAsociados = async (
    creditoId,
    client = pool
) => {

    const result = await client.query(
        `SELECT EXISTS (
            SELECT 1
            FROM pagos p
            JOIN cuotas c
                ON c.id = p.cuota_id
            WHERE c.credito_id = $1
        ) AS tiene_pagos`,
        [creditoId]
    );

    return result.rows[0].tiene_pagos;

};


// Anular crédito conservando historial
const anularCredito = async (
    {
        creditoId,
        usuarioId,
        motivo,
        tipoCancelacion
    },
    client
) => {

    const result = await client.query(
        `UPDATE creditos
         SET
            estado = 'cancelado',
            cancelado_por = $2,
            cancelado_en = NOW(),
            motivo_cancelacion = $3,
            tipo_cancelacion = $4,
            actualizado_en = NOW()
         WHERE id = $1
           AND estado IN ('activo', 'mora')
         RETURNING
            id,
            ruta_id,
            monto,
            estado,
            cancelado_por,
            cancelado_en,
            motivo_cancelacion,
            tipo_cancelacion,
            actualizado_en`,
        [
            creditoId,
            usuarioId,
            motivo,
            tipoCancelacion
        ]
    );

    return result.rows[0];

};



module.exports = {
    crearCredito,
    listarCreditos,
    listarCreditosPorCobrador,
    obtenerCreditoPorId,
    obtenerCreditoPorIdYCobrador,
    listarCuotasPorCredito,
    tieneCreditosPendientes,
    obtenerRutaDeCredito,
    obtenerCreditoParaActualizar,
    tienePagosAsociados,
    anularCredito,
    verificarOperacionCredito
};


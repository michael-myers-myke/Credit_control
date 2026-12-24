const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');


let pool;
let server;
let baseURL;


// ========================================
// CONFIGURACIÓN SEGURA
// ========================================

const configurarEntorno = () => {

    const archivo = path.resolve(
        __dirname,
        '../../../.env.test'
    );

    const resultado = dotenv.config({
        path: archivo,
        override: true
    });

    if (resultado.error) {

        throw new Error(
            'No se encontró el archivo backend/.env.test.'
        );

    }

    const variables = resultado.parsed;

    const requeridas = [

        'NODE_ENV',
        'PAGOS_INTEGRATION_TESTS',
        'PAGOS_REGISTRO_QA',
        'DB_HOST',
        'DB_PORT',
        'DB_NAME',
        'DB_USER',
        'DB_PASSWORD',
        'JWT_SECRET'

    ];

    for (const variable of requeridas) {

        if (!variables[variable]?.trim()) {

            throw new Error(
                `Falta configurar ${variable} en .env.test.`
            );

        }

    }

    assert.equal(
        variables.PAGOS_INTEGRATION_TESTS,
        'true',
        'Las pruebas de integración no están autorizadas.'
    );

    assert.equal(
        variables.NODE_ENV,
        'development'
    );

    assert.equal(
        variables.PAGOS_REGISTRO_QA,
        'true'
    );

    assert.match(

        variables.DB_NAME,

        /(?:_test|_qa)$/i,

        'La base debe terminar en _test o _qa.'

    );

    assert.ok(

        ['localhost', '127.0.0.1', '::1']
            .includes(variables.DB_HOST),

        'Las pruebas solo admiten PostgreSQL local.'

    );

};


// ========================================
// INICIAR ENTORNO
// ========================================

const iniciarEntorno = async () => {

    configurarEntorno();

    pool = require('../../db/pool');

    const resultado = await pool.query(`

        SELECT current_database() AS nombre

    `);

    assert.equal(

        resultado.rows[0].nombre,

        process.env.DB_NAME,

        'La conexión apunta a una base incorrecta.'

    );

    assert.match(

        resultado.rows[0].nombre,

        /(?:_test|_qa)$/i

    );

    // Protección adicional: autorización
    // registrada dentro de la propia base.
    const autorizacion = await pool.query(`

        SELECT autorizado
        FROM public.qa_integracion_config
        WHERE id = 1

    `);

    assert.equal(

        autorizacion.rows[0]?.autorizado,

        true,

        'La base no está autorizada para integración.'

    );

    const app = require('../../app');

    server = app.listen(0, '127.0.0.1');

    await once(server, 'listening');

    baseURL =

        `http://127.0.0.1:${server.address().port}/api`;

};


// ========================================
// CERRAR ENTORNO
// ========================================

const cerrarEntorno = async () => {

    try {

        if (server) {

            await new Promise((resolve, reject) => {

                server.close(error => {

                    if (error) return reject(error);

                    resolve();

                });

            });

        }

    } finally {

        if (pool) {

            await pool.end();

        }

    }

};


// ========================================
// CREAR USUARIOS FICTICIOS
// ========================================

const crearUsuario = async (
    client,
    rol
) => {

    const identificador = randomUUID();

    const resultado = await client.query(`

        INSERT INTO usuarios (
            nombre,
            email,
            password_hash,
            rol
        )

        VALUES ($1, $2, $3, $4)

        RETURNING id, rol

    `, [

        `QA ${rol}`,

        `qa-${identificador}@example.invalid`,

        'hash-ficticio-no-utilizable',

        rol

    ]);

    return resultado.rows[0];

};


// ========================================
// CREAR ESCENARIO INDEPENDIENTE
// ========================================

const crearEscenario = async ({ dosCuotas = false } = {}) => {

    const client = await pool.connect();

    const identificador = randomUUID();

    try {

        await client.query('BEGIN');

        const administrador = await crearUsuario(
            client,
            'admin'
        );

        const cobrador = await crearUsuario(
            client,
            'cobrador'
        );

        const otroCobrador = await crearUsuario(
            client,
            'cobrador'
        );

        const asesor = await crearUsuario(
            client,
            'asesor'
        );


        const ciudad = (

            await client.query(`

                INSERT INTO ciudades (
                    nombre,
                    pais
                )

                VALUES ($1, 'Colombia')

                RETURNING id

            `, [

                `QA-${identificador}`

            ])

        ).rows[0];


        const ruta = (

            await client.query(`

                INSERT INTO rutas (
                    nombre,
                    cobrador_id,
                    id_ciudad
                )

                VALUES ($1, $2, $3)

                RETURNING id

            `, [

                `QA-${identificador}`,

                cobrador.id,

                ciudad.id

            ])

        ).rows[0];

        const cliente = (

            await client.query(`

        INSERT INTO clientes (
            ruta_id,
            creado_por,
            documento,
            nombre
        )

        VALUES ($1, $2, $3, $4)

        RETURNING id

    `, [

                ruta.id,

                administrador.id,

                `QA-${identificador.replace(/-/g, '').slice(0, 17)}`,

                'Cliente ficticio QA'

            ])

        ).rows[0];


        const cantidad = dosCuotas ? 2 : 1;
        const credito = (

            await client.query(`

                INSERT INTO creditos (
                    cliente_id,
                    usuario_id,
                    ruta_id,
                    monto,
                    tasa_interes,
                    num_cuotas,
                    periodicidad,
                    fecha_desembolso,
                    estado
                )

                VALUES (
                    $1,
                    $2,
                    $3,
                    100000,
                    0,
                    $4,
                    'semanal',
                    (NOW() AT TIME ZONE 'America/Bogota')::date,
                    'activo'
                )

                RETURNING id

            `, [

                cliente.id,

                administrador.id,

                ruta.id,
                cantidad

            ])

        ).rows[0];


        const { rows } = await client.query(`
            INSERT INTO cuotas (credito_id, numero_cuota, fecha_vencimiento, valor, estado)
            SELECT $1, n, (NOW() AT TIME ZONE 'America/Bogota')::date + 7 * n,
                   $3, 'pendiente'
            FROM generate_series(1, $2::int) AS n
            RETURNING id, numero_cuota
        `, [credito.id, cantidad, 100000 / cantidad]);

        await client.query('COMMIT');


        return {

            administrador,

            cobrador,

            otroCobrador,

            asesor,

            ciudadId: ciudad.id,

            rutaId: ruta.id,

            clienteId: cliente.id,

            creditoId: credito.id,

            cuotaId: rows.find(q => q.numero_cuota === 1).id,
            segundaCuotaId: rows.find(q => q.numero_cuota === 2)?.id

        };

    } catch (error) {

        await client.query('ROLLBACK');

        throw error;

    } finally {

        client.release();

    }

};


// ========================================
// AUTENTICACIÓN FICTICIA
// ========================================

const generarToken = usuario => {

    return jwt.sign(

        {

            id: usuario.id,

            rol: usuario.rol

        },

        process.env.JWT_SECRET,

        {

            algorithm: 'HS256',

            expiresIn: '1h'

        }

    );

};


// ========================================
// SOLICITUDES HTTP
// ========================================

const solicitar = async (

    endpoint,

    {

        usuario,

        method = 'GET',

        datos,

        idempotencyKey

    } = {}

) => {

    const headers = {

        'Content-Type': 'application/json'

    };

    if (usuario) {

        headers.Authorization =

            `Bearer ${generarToken(usuario)}`;

    }

    if (idempotencyKey) {

        headers['Idempotency-Key'] =

            idempotencyKey;

    }

    const respuesta = await fetch(

        `${baseURL}${endpoint}`,

        {

            method,

            headers,

            body: datos === undefined

                ? undefined

                : JSON.stringify(datos),

            signal: AbortSignal.timeout(15000)

        }

    );

    const texto = await respuesta.text();

    let body;

    try {

        body = JSON.parse(texto);

    } catch {

        body = texto;

    }

    return {

        status: respuesta.status,

        body

    };

};


// ========================================
// OPERACIONES DE PAGO
// ========================================

const crearDatosPago = (

    escenario,

    cambios = {}

) => ({

    cuota_id: escenario.cuotaId,

    monto: '30000.00',

    metodo_pago: 'efectivo',

    saldo_esperado: '100000.00',

    ...cambios

});


const registrarPago = (

    usuario,

    datos,

    idempotencyKey

) => solicitar('/pagos', {

    usuario,

    method: 'POST',

    datos,

    idempotencyKey

});


const verificarOperacion = (

    usuario,

    idempotencyKey

) => solicitar(

    `/pagos/operaciones/${idempotencyKey}`,

    { usuario }

);


const descartarOperacion = (

    administrador,

    propietario,

    idempotencyKey,

    datos,

    motivo = 'Descarte ficticio de integración QA'

) => solicitar(

    `/pagos/operaciones/${propietario.id}/${idempotencyKey}/descartar`,

    {

        usuario: administrador,

        method: 'PATCH',

        datos: {

            ...datos,

            motivo

        }

    }

);


// ========================================
// VERIFICACIONES DIRECTAS EN POSTGRESQL
// ========================================

const consultarEstadoCuota = async cuotaId => {

    const resultado = await pool.query(`

        SELECT

            q.estado AS estado_cuota,

            c.estado AS estado_credito,

            COUNT(p.id)::int AS cantidad_pagos,

            COALESCE(
                SUM(p.monto), 0
            )::text AS total_pagado,

            (
                q.valor -
                COALESCE(SUM(p.monto), 0)
            )::text AS saldo_pendiente

        FROM cuotas q

        JOIN creditos c
            ON c.id = q.credito_id

        LEFT JOIN pagos p
            ON p.cuota_id = q.id

        WHERE q.id = $1

        GROUP BY
            q.id,
            q.estado,
            q.valor,
            c.estado

    `, [cuotaId]);

    return resultado.rows[0];

};


const consultarOperacion = async (

    usuarioId,

    idempotencyKey

) => {

    const resultado = await pool.query(`

        SELECT *
        FROM pagos_operaciones

        WHERE usuario_id = $1
            AND idempotency_key = $2

    `, [

        usuarioId,

        idempotencyKey

    ]);

    return resultado.rows[0] ?? null;

};


const prepararOperacionPendiente = async (

    usuario,

    datos,

    idempotencyKey

) => {

    await pool.query(`

        INSERT INTO pagos_operaciones (

            usuario_id,
            idempotency_key,
            cuota_id,
            monto,
            metodo_pago,
            saldo_esperado,
            estado

        )

        VALUES (
            $1, $2, $3, $4, $5, $6, 'pendiente'
        )

    `, [

        usuario.id,

        idempotencyKey,

        datos.cuota_id,

        datos.monto,

        datos.metodo_pago,

        datos.saldo_esperado

    ]);

};


const desactivarRuta = async rutaId => {

    await pool.query(`

        UPDATE rutas

        SET activa = false

        WHERE id = $1

    `, [rutaId]);

};



/* ========================================
   ESCENARIOS FINANCIEROS QA
======================================== */

const obtenerFechaColombia = async () => {

    const resultado = await pool.query(`
        SELECT TO_CHAR(
            NOW() AT TIME ZONE 'America/Bogota',
            'YYYY-MM-DD'
        ) AS fecha
    `);

    return resultado.rows[0].fecha;

};


const crearEscenarioFinanciero = async (opciones) => {

    const fecha = await obtenerFechaColombia();

    const escenario = await crearEscenario(opciones);

    await pool.query(`

        INSERT INTO caja_movimientos (
            ruta_id,
            tipo,
            monto,
            descripcion,
            usuario_id,
            fecha
        )

        VALUES (
            $1,
            'base_inicial',
            200000,
            'Base inicial ficticia QA',
            $2,
            $3
        )

    `, [
        escenario.rutaId,
        escenario.administrador.id,
        fecha
    ]);

    return {
        ...escenario,
        fecha
    };

};


/* ========================================
   SOLICITUDES DE CIERRES
======================================== */

const cerrarDiaQA = (
    usuario,
    escenario
) => solicitar('/cierres', {

    usuario,

    method: 'POST',

    datos: {
        ruta_id: escenario.rutaId,
        fecha: escenario.fecha
    }

});


/* ========================================
   CONSULTAS FINANCIERAS
======================================== */

const consultarCajaQA = async escenario => {

    const {
        calcularCaja
    } = require('../../models/cajaModel');

    return calcularCaja(
        escenario.rutaId,
        escenario.fecha,
        pool
    );

};


const consultarCierreQA = async escenario => {

    const resultado = await pool.query(`

        SELECT
            id,
            ruta_id,
            caja_final::text,
            total_cobrado::text,
            total_prestado::text,
            total_gastos::text,
            cerrado_por

        FROM cierres_dia

        WHERE ruta_id = $1
            AND fecha = $2::date
            AND reabierto_en IS NULL

    `, [
        escenario.rutaId,
        escenario.fecha
    ]);

    assert.ok(
        resultado.rows.length <= 1,
        'Existe más de un cierre vigente'
    );

    return resultado.rows[0] ?? null;

};


const consultarPagosRutaQA = async escenario => {

    const resultado = await pool.query(`

        SELECT
            COUNT(*)::int AS cantidad,

            COALESCE(
                SUM(monto),
                0
            )::numeric(20, 2)::text AS total

        FROM pagos

        WHERE ruta_id = $1

    `, [
        escenario.rutaId
    ]);

    return resultado.rows[0];

};


/* ========================================
   EXPORTACIONES
======================================== */

module.exports = {

    iniciarEntorno,

    cerrarEntorno,

    crearEscenario,

    crearDatosPago,

    solicitar,

    registrarPago,

    verificarOperacion,

    descartarOperacion,

    consultarEstadoCuota,

    consultarOperacion,

    prepararOperacionPendiente,

    desactivarRuta,

    randomUUID,

    // Nuevas funciones financieras

    obtenerFechaColombia,

    crearEscenarioFinanciero,

    cerrarDiaQA,

    consultarCajaQA,

    consultarCierreQA,

    consultarPagosRutaQA

};

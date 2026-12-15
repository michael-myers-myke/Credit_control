
const { ErrorNegocio } = require('../utils/errores');

const {
    crearRuta,
    listarRutas,
    listarRutasPorId,
    actualizarRuta,
    cambiarEstadoRuta,
    obtenerRutaParaActualizar
} = require('../models/rutasModel');

const {
    obtenerUsuarioParaActualizar
} = require('../models/userModel');

const {
    existeCiudad
} = require('../models/ciudadesModel');

const {
    tieneCreditosPendientes
} = require('../models/creditosModel');

const {
    listarFechasSinCierre
} = require('../models/cierresModel');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    obtenerSaldoCajaCentavos
} = require('../utils/saldoCaja');

const { hoyColombia } = require('../utils/fechas');


// Validar identificadores
const validarId = (valor, campo) => {

    if (
        typeof valor !== 'number' &&
        typeof valor !== 'string'
    ) {
        throw new ErrorNegocio(
            `${campo} inválido`,
            400
        );
    }

    if (
        typeof valor === 'string' &&
        !/^\d+$/.test(valor.trim())
    ) {
        throw new ErrorNegocio(
            `${campo} inválido`,
            400
        );
    }

    const id = Number(valor);

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {
        throw new ErrorNegocio(
            `${campo} inválido`,
            400
        );
    }

    return id;

};


// Validar nombre de la ruta
const validarNombre = (nombre) => {

    if (typeof nombre !== 'string') {
        throw new ErrorNegocio(
            'El nombre de la ruta es obligatorio',
            400
        );
    }

    const nombreLimpio = nombre.trim();

    if (
        nombreLimpio.length < 2 ||
        nombreLimpio.length > 100
    ) {
        throw new ErrorNegocio(
            'El nombre debe tener entre 2 y 100 caracteres',
            400
        );
    }

    return nombreLimpio;

};


// Validar cobrador
const validarCobrador = async (id, client) => {

    const cobrador = await obtenerUsuarioParaActualizar(
        id,
        client
    );

    if (!cobrador) {
        throw new ErrorNegocio(
            'El cobrador indicado no existe',
            404
        );
    }

    if (cobrador.rol !== 'cobrador') {
        throw new ErrorNegocio(
            'El usuario seleccionado no tiene el rol cobrador',
            409
        );
    }

    if (!cobrador.activo) {
        throw new ErrorNegocio(
            'El cobrador seleccionado está inactivo',
            409
        );
    }

    return cobrador;

};


// Validar desactivación de una ruta
const validarDesactivacionRuta = async (
    rutaId,
    client
) => {

    // No permitir créditos pendientes
    const tienePendientes =
        await tieneCreditosPendientes(
            rutaId,
            client
        );

    if (tienePendientes) {
        throw new ErrorNegocio(
            'No puedes desactivar esta ruta porque tiene créditos pendientes',
            409
        );
    }

    // Todas las fechas operativas deben estar cerradas
    const fechasPendientes =
        await listarFechasSinCierre(
            rutaId,
            client
        );

    if (fechasPendientes.length > 0) {
        throw new ErrorNegocio(
            `La ruta tiene ${fechasPendientes.length} fechas sin cierre contable. Primera fecha pendiente: ${fechasPendientes[0]}`,
            409
        );
    }

    // RF-04: El saldo de caja debe ser cero
    const saldoCentavos =
        await obtenerSaldoCajaCentavos(
            rutaId,
            hoyColombia(),
            client
        );

    if (saldoCentavos !== 0n) {
        throw new ErrorNegocio(
            'No puedes desactivar la ruta mientras tenga un saldo de caja diferente de cero',
            409
        );
    }

};


// Ejecutar transacción con errores específicos de rutas
const ejecutarTransaccionRuta = async (operacion) => {

    try {

        return await ejecutarTransaccion(operacion);

    } catch (error) {

        // Nombre duplicado dentro de una ciudad
        if (
            error.code === '23505' &&
            error.constraint ===
            'uq_rutas_ciudad_nombre_normalizado'
        ) {
            throw new ErrorNegocio(
                'Ya existe una ruta con ese nombre en esta ciudad',
                409
            );
        }

        // Referencia inexistente
        if (error.code === '23503') {
            throw new ErrorNegocio(
                'La ciudad o el cobrador indicado no existe',
                409
            );
        }

        // Conflictos concurrentes
        if (
            error.code === '40P01' ||
            error.code === '40001'
        ) {
            throw new ErrorNegocio(
                'Conflicto concurrente. Intenta nuevamente',
                409
            );
        }

        throw error;

    }

};


// Crear ruta
const crearRutaService = async (datos) => {

    const nombre = validarNombre(datos.nombre);

    const ciudadId = validarId(
        datos.id_ciudad,
        'ID de ciudad'
    );

    const cobradorId = validarId(
        datos.cobrador_id,
        'ID de cobrador'
    );

    return ejecutarTransaccionRuta(async (client) => {

        const ciudadExiste = await existeCiudad(
            ciudadId,
            client
        );

        if (!ciudadExiste) {
            throw new ErrorNegocio(
                'La ciudad indicada no existe',
                404
            );
        }

        await validarCobrador(
            cobradorId,
            client
        );

        const ruta = await crearRuta(
            nombre,
            ciudadId,
            cobradorId,
            client
        );

        return listarRutasPorId(
            ruta.id,
            null,
            client
        );

    });

};


// Determinar alcance de consulta
const obtenerFiltroCobrador = (usuario) => {

    if (!usuario) {
        throw new ErrorNegocio(
            'Usuario no autenticado',
            401
        );
    }

    if (usuario.rol === 'admin') {
        return null;
    }

    if (usuario.rol === 'cobrador') {
        return validarId(
            usuario.id,
            'ID de usuario'
        );
    }

    throw new ErrorNegocio(
        'No tienes permisos para consultar rutas',
        403
    );

};


// Listar rutas
const listarRutasService = async (usuario) => {

    const cobradorId =
        obtenerFiltroCobrador(usuario);

    return listarRutas(cobradorId);

};


// Consultar ruta por ID
const listarRutaPorIdService = async (
    id,
    usuario
) => {

    const rutaId = validarId(
        id,
        'ID de ruta'
    );

    const cobradorId =
        obtenerFiltroCobrador(usuario);

    const ruta = await listarRutasPorId(
        rutaId,
        cobradorId
    );

    if (!ruta) {
        throw new ErrorNegocio(
            'Ruta no encontrada',
            404
        );
    }

    return ruta;

};


// Actualizar ruta
const actualizarRutaService = async (
    id,
    datos
) => {

    const rutaId = validarId(
        id,
        'ID de ruta'
    );

    // La ciudad no puede modificarse
    if (
        Object.prototype.hasOwnProperty.call(
            datos,
            'id_ciudad'
        )
    ) {
        throw new ErrorNegocio(
            'No está permitido modificar la ciudad de una ruta',
            400
        );
    }

    // El estado tiene su propio endpoint
    if (
        Object.prototype.hasOwnProperty.call(
            datos,
            'activa'
        )
    ) {
        throw new ErrorNegocio(
            'Utiliza el endpoint de estado para esta operación',
            400
        );
    }

    const nombre = validarNombre(datos.nombre);

    const cobradorId = validarId(
        datos.cobrador_id,
        'ID de cobrador'
    );

    return ejecutarTransaccionRuta(async (client) => {

        // Bloquear cobrador de destino
        await validarCobrador(
            cobradorId,
            client
        );

        // Bloquear ruta
        const rutaActual =
            await obtenerRutaParaActualizar(
                rutaId,
                client
            );

        if (!rutaActual) {
            throw new ErrorNegocio(
                'Ruta no encontrada',
                404
            );
        }

        await actualizarRuta(
            rutaId,
            nombre,
            cobradorId,
            client
        );

        return listarRutasPorId(
            rutaId,
            null,
            client
        );

    });

};


// Cambiar estado de ruta
const cambiarEstadoRutaService = async (
    id,
    activa,
    usuarioId
) => {

    const rutaId = validarId(
        id,
        'ID de ruta'
    );

    if (
        !Number.isInteger(usuarioId) ||
        usuarioId <= 0 ||
        usuarioId > 2147483647
    ) {
        throw new ErrorNegocio(
            'Usuario no autorizado',
            401
        );
    }

    if (typeof activa !== 'boolean') {
        throw new ErrorNegocio(
            'El estado debe ser un valor booleano',
            400
        );
    }

    return ejecutarTransaccionRuta(async (client) => {

        const rutaInicial = await listarRutasPorId(
            rutaId,
            null,
            client
        );

        if (!rutaInicial) {
            throw new ErrorNegocio(
                'Ruta no encontrada',
                404
            );
        }

        // Bloquear usuarios en orden ascendente
        const idsUsuarios = [
            ...new Set(
                activa
                    ? [
                        usuarioId,
                        rutaInicial.cobrador_id
                    ]
                    : [usuarioId]
            )
        ].sort((a, b) => a - b);

        const usuariosBloqueados = new Map();

        for (const usuarioIdActual of idsUsuarios) {

            const usuario =
                await obtenerUsuarioParaActualizar(
                    usuarioIdActual,
                    client
                );

            usuariosBloqueados.set(
                usuarioIdActual,
                usuario
            );

        }

        const administrador =
            usuariosBloqueados.get(usuarioId);

        if (!administrador || !administrador.activo) {
            throw new ErrorNegocio(
                'Usuario no autorizado',
                401
            );
        }

        if (administrador.rol !== 'admin') {
            throw new ErrorNegocio(
                'No tienes permisos para cambiar el estado de la ruta',
                403
            );
        }

        // Validar cobrador al activar
        if (activa) {

            await validarCobrador(
                rutaInicial.cobrador_id,
                client
            );

        }

        // Bloquear ruta
        const rutaActual =
            await obtenerRutaParaActualizar(
                rutaId,
                client
            );

        if (!rutaActual) {
            throw new ErrorNegocio(
                'Ruta no encontrada',
                404
            );
        }

        // Detectar reasignaciones concurrentes
        if (
            activa &&
            rutaInicial.cobrador_id !==
            rutaActual.cobrador_id
        ) {
            throw new ErrorNegocio(
                'La asignación de la ruta cambió. Intenta nuevamente',
                409
            );
        }

        // Proteger desactivación
        if (
            rutaActual.activa &&
            activa === false
        ) {

            await validarDesactivacionRuta(
                rutaId,
                client
            );

        }

        // Actualizar únicamente si cambia el estado
        if (rutaActual.activa !== activa) {

            await cambiarEstadoRuta(
                rutaId,
                activa,
                client
            );

        }

        return listarRutasPorId(
            rutaId,
            null,
            client
        );

    });

};


module.exports = {
    crearRutaService,
    listarRutasService,
    listarRutaPorIdService,
    actualizarRutaService,
    cambiarEstadoRutaService
};

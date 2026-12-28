
const { ErrorNegocio } = require('../utils/errores');

const {
    cambiarEstadoCliente,
    crearCliente,
    obtenerContextoCliente,
    obtenerClienteParaActualizar,
    obtenerDireccionPrincipalParaActualizar,
    actualizarCliente,
    actualizarDireccionPrincipal
} = require('../models/clientesModel');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');

const {
    bloquearUsuarioYRuta,
    validarId
} = require('../utils/contextoFinanciero');


// Roles autorizados
const ROLES_PERMITIDOS = ['admin', 'cobrador'];


// Validar objetos
const validarObjeto = (valor, campo) => {

    if (
        !valor ||
        typeof valor !== 'object' ||
        Array.isArray(valor)
    ) {
        throw new ErrorNegocio(
            `${campo} debe ser un objeto válido`,
            400
        );
    }

};


// Validar campos permitidos
const validarCamposPermitidos = (
    datos,
    camposPermitidos
) => {

    for (const campo of Object.keys(datos)) {

        if (!camposPermitidos.includes(campo)) {

            throw new ErrorNegocio(
                `El campo ${campo} no está permitido`,
                400
            );

        }

    }

};


// Normalizar identificadores
const normalizarId = (valor, campo) => {

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^\d+$/.test(String(valor))
    ) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    const id = Number(valor);

    if (!validarId(id)) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    return id;

};


// Validar longitud máxima
const validarLongitud = (
    valor,
    campo,
    maximo
) => {

    if ([...valor].length > maximo) {
        throw new ErrorNegocio(
            `${campo} no puede superar ${maximo} caracteres`,
            400
        );
    }

};


// Validar textos obligatorios
const validarTextoObligatorio = (
    valor,
    campo,
    maximo
) => {

    if (
        typeof valor !== 'string' ||
        valor.trim().length === 0
    ) {
        throw new ErrorNegocio(
            `${campo} es obligatorio`,
            400
        );
    }

    const texto = valor.trim();

    validarLongitud(texto, campo, maximo);

    return texto;

};


// Normalizar textos opcionales
const normalizarTextoOpcional = (
    valor,
    campo,
    maximo
) => {

    if (valor == null) {
        return null;
    }

    if (typeof valor !== 'string') {
        throw new ErrorNegocio(
            `${campo} debe ser un texto válido`,
            400
        );
    }

    const texto = valor.trim();

    validarLongitud(texto, campo, maximo);

    return texto || null;

};


// Validar coordenadas opcionales
const normalizarCoordenada = (
    valor,
    minimo,
    maximo,
    campo
) => {

    if (valor == null) {
        return null;
    }

    if (
        !['number', 'string'].includes(typeof valor) ||
        !/^-?\d+(\.\d+)?$/.test(String(valor))
    ) {
        throw new ErrorNegocio(
            `${campo} debe ser un número válido`,
            400
        );
    }

    const coordenada = Number(valor);

    if (
        !Number.isFinite(coordenada) ||
        coordenada < minimo ||
        coordenada > maximo
    ) {
        throw new ErrorNegocio(
            `${campo} debe estar entre ${minimo} y ${maximo}`,
            400
        );
    }

    return coordenada;

};


// Normalizar información personal
const normalizarDatosCliente = (datos) => {

    return {

        nombre: validarTextoObligatorio(
            datos.nombre,
            'El nombre',
            100
        ),

        documento: validarTextoObligatorio(
            datos.documento,
            'El documento',
            20
        ),

        telefono: normalizarTextoOpcional(
            datos.telefono,
            'El teléfono',
            20
        )

    };

};


// Normalizar dirección
const normalizarDireccion = (direccion) => {

    validarObjeto(direccion, 'La dirección');

    return {

        direccion: validarTextoObligatorio(
            direccion.direccion,
            'La dirección',
            200
        ),

        referencia: normalizarTextoOpcional(
            direccion.referencia,
            'La referencia',
            200
        ),

        latitud: normalizarCoordenada(
            direccion.latitud,
            -90,
            90,
            'La latitud'
        ),

        longitud: normalizarCoordenada(
            direccion.longitud,
            -180,
            180,
            'La longitud'
        )

    };

};


// Crear cliente de forma transaccional
const crearClienteService = async ({
    datos,
    usuarioId
}) => {

    validarObjeto(datos, 'Los datos del cliente');

    validarCamposPermitidos(datos, [
        'nombre',
        'documento',
        'telefono',
        'ruta_id',
        'direccion'
    ]);

    validarObjeto(datos.direccion, 'La dirección');

    validarCamposPermitidos(datos.direccion, [
        'ciudad_id',
        'direccion',
        'referencia',
        'latitud',
        'longitud'
    ]);

    const rutaId = normalizarId(
        datos.ruta_id,
        'ruta_id'
    );

    // Mantener compatibilidad con peticiones anteriores
    const ciudadSolicitada =
        Object.hasOwn(datos.direccion, 'ciudad_id')
            ? normalizarId(
                datos.direccion.ciudad_id,
                'ciudad_id'
            )
            : null;

    const clienteNormalizado =
        normalizarDatosCliente(datos);

    const direccionNormalizada =
        normalizarDireccion(datos.direccion);

    return ejecutarTransaccion(async (client) => {

        // Bloquear usuario y ruta
        const { usuario, ruta } =
            await bloquearUsuarioYRuta({
                usuarioId,
                rutaId,
                rolesPermitidos: ROLES_PERMITIDOS,
                client
            });

        // La ciudad debe coincidir con la ruta
        if (
            ciudadSolicitada !== null &&
            ciudadSolicitada !== ruta.id_ciudad
        ) {
            throw new ErrorNegocio(
                'La ciudad del cliente debe coincidir con la ciudad de la ruta',
                400
            );
        }

        // Obtener ciudad directamente de la ruta
        return crearCliente(
            {
                ...clienteNormalizado,
                rutaId: ruta.id,
                creadoPor: usuario.id,
                direccion: {
                    ...direccionNormalizada,
                    ciudad_id: ruta.id_ciudad
                }
            },
            client
        );

    });

};


// Actualizar cliente y dirección principal
const actualizarClienteService = async ({
    id,
    datos,
    usuarioId
}) => {

    const clienteId = normalizarId(
        id,
        'El ID del cliente'
    );

    validarObjeto(datos, 'Los datos del cliente');

    // No permitir modificar campos permanentes
    validarCamposPermitidos(datos, [
        'nombre',
        'documento',
        'telefono',
        'direccion'
    ]);

    validarObjeto(datos.direccion, 'La dirección');

    validarCamposPermitidos(datos.direccion, [
        'direccion',
        'referencia',
        'latitud',
        'longitud'
    ]);

    const clienteNormalizado =
        normalizarDatosCliente(datos);

    const direccionNormalizada =
        normalizarDireccion(datos.direccion);

    return ejecutarTransaccion(async (client) => {

        // 1. Obtener contexto sin bloquear
        const contexto = await obtenerContextoCliente(
            clienteId,
            client
        );

        if (!contexto) {
            throw new ErrorNegocio(
                'Cliente no encontrado',
                404
            );
        }

        // 2. Bloquear usuario y ruta
        const { ruta } = await bloquearUsuarioYRuta({
            usuarioId,
            rutaId: contexto.ruta_id,
            rolesPermitidos: ROLES_PERMITIDOS,
            client
        });

        // 3. Bloquear cliente
        const cliente = await obtenerClienteParaActualizar(
            clienteId,
            client
        );

        if (!cliente) {
            throw new ErrorNegocio(
                'Cliente no encontrado',
                404
            );
        }

        // 4. Revalidar contexto después del bloqueo
        if (cliente.ruta_id !== ruta.id) {
            throw new ErrorNegocio(
                'La asignación del cliente cambió. Intenta nuevamente',
                409
            );
        }

        if (cliente.activo === false) {
            throw new ErrorNegocio('El cliente está deshabilitado', 409);
        }

        // 5. Bloquear dirección principal
        const direccionPrincipal =
            await obtenerDireccionPrincipalParaActualizar(
                clienteId,
                client
            );

        if (!direccionPrincipal) {
            throw new ErrorNegocio(
                'El cliente no tiene una dirección principal registrada',
                409
            );
        }

        // 6. Actualizar información personal
        const clienteActualizado =
            await actualizarCliente(
                clienteId,
                clienteNormalizado,
                client
            );

        if (!clienteActualizado) {
            throw new ErrorNegocio(
                'No fue posible actualizar el cliente',
                409
            );
        }

        // 7. Actualizar dirección principal
        const direccionActualizada =
            await actualizarDireccionPrincipal(
                direccionPrincipal.id,
                clienteId,
                {
                    ...direccionNormalizada,
                    ciudad_id: ruta.id_ciudad
                },
                client
            );

        if (!direccionActualizada) {
            throw new ErrorNegocio(
                'No fue posible actualizar la dirección',
                409
            );
        }

        // 8. Retornar ambos registros
        return {
            ...clienteActualizado,
            direccion: direccionActualizada
        };

    });

};


const { obtenerUsuarioParaActualizar } = require('../models/userModel');

const cambiarEstadoClienteService = async ({ id, usuarioId, activo, documento }) => {
    const clienteId = normalizarId(id, 'id');
    if (typeof activo !== 'boolean' || typeof documento !== 'string') {
        throw new ErrorNegocio('Estado o documento inválido', 400);
    }

    return ejecutarTransaccion(async client => {
        const usuario = await obtenerUsuarioParaActualizar(usuarioId, client);
        if (!usuario?.activo || usuario.rol !== 'admin') {
            throw new ErrorNegocio('Se requiere un administrador activo', 403);
        }

        // Mismo bloqueo que el alta de crédito para evitar operaciones simultáneas.
        const cliente = await obtenerClienteParaActualizar(clienteId, client);
        if (!cliente) throw new ErrorNegocio('Cliente no encontrado', 404);
        if (cliente.documento !== documento) {
            throw new ErrorNegocio('El documento cambió. Actualiza la lista e intenta de nuevo.', 409);
        }

        const resultado = await cambiarEstadoCliente(clienteId, activo, client);
        if (!resultado) {
            throw new ErrorNegocio('El cliente tiene créditos activos o en mora.', 409);
        }
        return resultado;
    });
};

module.exports = {
    cambiarEstadoClienteService,
    crearClienteService,
    actualizarClienteService
};

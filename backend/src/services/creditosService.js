
const { ErrorNegocio } = require('../utils/errores');

const {
    ejecutarTransaccion
} = require('../utils/transacciones');


const TIPOS_CANCELACION = [
    'error_registro',
    'devolucion_completa'
];


// Factory del servicio de créditos
const crearCreditosService = (dependencias) => {

    // Recibir dependencias
    const {
        pool,
        hoyColombia,
        obtenerUsuarioParaActualizar,
        obtenerRutaParaActualizar,
        obtenerRutaDeCredito,
        obtenerCreditoParaActualizar,
        tienePagosAsociados,
        anularCredito,
        existenCierresDesdeFecha,
        obtenerDevolucionPorCredito,
        registrarDevolucionCredito
    } = dependencias;


    // Validar datos de anulación
    const validarDatosAnulacion = ({
        creditoId,
        usuarioId,
        motivo,
        tipoCancelacion
    }) => {

        if (
            !Number.isInteger(creditoId) ||
            creditoId <= 0
        ) {
            throw new ErrorNegocio(
                'El ID del crédito no es válido',
                400
            );
        }

        if (
            !Number.isInteger(usuarioId) ||
            usuarioId <= 0
        ) {
            throw new ErrorNegocio(
                'Usuario no autorizado',
                401
            );
        }

        if (!TIPOS_CANCELACION.includes(tipoCancelacion)) {
            throw new ErrorNegocio(
                'Tipo de cancelación no permitido',
                400
            );
        }

        if (typeof motivo !== 'string') {
            throw new ErrorNegocio(
                'El motivo de cancelación es obligatorio',
                400
            );
        }

        const motivoNormalizado = motivo.trim();

        if (
            motivoNormalizado.length < 10 ||
            motivoNormalizado.length > 500
        ) {
            throw new ErrorNegocio(
                'El motivo debe tener entre 10 y 500 caracteres',
                400
            );
        }

        return motivoNormalizado;

    };


    // Validar administrador
    const validarAdministrador = async (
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

        if (usuario.rol !== 'admin') {
            throw new ErrorNegocio(
                'Solo un administrador puede anular créditos',
                403
            );
        }

        return usuario;

    };


    // Bloquear ruta y crédito
    const bloquearRutaYCredito = async (
        creditoId,
        client
    ) => {

        const contexto = await obtenerRutaDeCredito(
            creditoId,
            client
        );

        if (!contexto) {
            throw new ErrorNegocio(
                'Crédito no encontrado',
                404
            );
        }

        const ruta =
            await obtenerRutaParaActualizar(
                contexto.ruta_id,
                client
            );

        if (!ruta) {
            throw new ErrorNegocio(
                'Ruta no encontrada',
                404
            );
        }

        if (!ruta.activa) {
            throw new ErrorNegocio(
                'No puedes anular créditos de una ruta inactiva',
                409
            );
        }

        const credito =
            await obtenerCreditoParaActualizar(
                creditoId,
                client
            );

        if (!credito) {
            throw new ErrorNegocio(
                'Crédito no encontrado',
                404
            );
        }

        if (credito.ruta_id !== ruta.id) {
            throw new ErrorNegocio(
                'La ruta del crédito cambió. Intenta nuevamente',
                409
            );
        }

        return {
            ruta,
            credito
        };

    };


    // Validar estado financiero
    const validarEstadoFinanciero = async (
        credito,
        client
    ) => {

        if (!['activo', 'mora'].includes(credito.estado)) {
            throw new ErrorNegocio(
                `No puedes anular un crédito en estado ${credito.estado}`,
                409
            );
        }

        const tienePagos = await tienePagosAsociados(
            credito.id,
            client
        );

        if (tienePagos) {
            throw new ErrorNegocio(
                'No puedes anular un crédito con pagos asociados',
                409
            );
        }

        const devolucion =
            await obtenerDevolucionPorCredito(
                credito.id,
                client
            );

        if (devolucion) {
            throw new ErrorNegocio(
                'El crédito ya tiene una devolución registrada',
                409
            );
        }

    };


    // Validar cierres contables
    const validarCierresAnulacion = async (
        credito,
        tipoCancelacion,
        fechaOperacion,
        client
    ) => {

        if (credito.fecha_desembolso > fechaOperacion) {
            throw new ErrorNegocio(
                'La fecha de desembolso es posterior a la fecha de operación',
                409
            );
        }

        const fechaAfectada =
            tipoCancelacion === 'error_registro'
                ? credito.fecha_desembolso
                : fechaOperacion;

        const existenCierres =
            await existenCierresDesdeFecha(
                credito.ruta_id,
                fechaAfectada,
                client
            );

        if (existenCierres) {
            throw new ErrorNegocio(
                'La operación afecta cierres contables vigentes',
                409
            );
        }

    };


    // Servicio de anulación
    const anularCreditoService = async ({
        creditoId,
        usuarioId,
        motivo,
        tipoCancelacion
    }) => {

        const motivoNormalizado =
            validarDatosAnulacion({
                creditoId,
                usuarioId,
                motivo,
                tipoCancelacion
            });

        // Utilizar la transacción compartida
        // con el pool recibido por inyección
        return ejecutarTransaccion(async (client) => {

            // Bloquear y validar administrador
            const usuario =
                await validarAdministrador(
                    usuarioId,
                    client
                );

            // Bloquear ruta y crédito
            const { ruta, credito } =
                await bloquearRutaYCredito(
                    creditoId,
                    client
                );

            // Validar estado financiero
            await validarEstadoFinanciero(
                credito,
                client
            );

            const fechaOperacion = hoyColombia();

            // Validar cierres afectados
            await validarCierresAnulacion(
                credito,
                tipoCancelacion,
                fechaOperacion,
                client
            );

            // Actualizar crédito y auditoría
            const creditoActualizado =
                await anularCredito(
                    {
                        creditoId: credito.id,
                        usuarioId: usuario.id,
                        motivo: motivoNormalizado,
                        tipoCancelacion
                    },
                    client
                );

            if (!creditoActualizado) {
                throw new ErrorNegocio(
                    'No fue posible actualizar el crédito',
                    409
                );
            }

            let devolucion = null;

            // Registrar devolución si corresponde
            if (
                tipoCancelacion ===
                'devolucion_completa'
            ) {

                devolucion =
                    await registrarDevolucionCredito(
                        {
                            creditoId: credito.id,
                            rutaId: ruta.id,
                            monto: credito.monto,
                            usuarioId: usuario.id,
                            fecha: fechaOperacion,
                            descripcion:
                                `Devolución completa del crédito #${credito.id}`
                        },
                        client
                    );

                if (!devolucion) {
                    throw new ErrorNegocio(
                        'No fue posible registrar la devolución',
                        409
                    );
                }

            }

            return {
                credito: creditoActualizado,
                devolucion
            };

        }, pool);

    };


    return {
        anularCreditoService
    };

};


// Instancia del servicio para producción
let servicioReal;


// Mantener compatibilidad con controladores
const anularCreditoService = async (datos) => {

    if (!servicioReal) {

        const dependenciasReales = require(
            './creditosDependencies'
        );

        servicioReal = crearCreditosService(
            dependenciasReales
        );

    }

    return servicioReal.anularCreditoService(datos);

};


module.exports = {
    crearCreditosService,
    anularCreditoService
};

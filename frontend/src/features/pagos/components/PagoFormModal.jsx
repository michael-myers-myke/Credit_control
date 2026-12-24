import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'
import { useRef, useState } from 'react'

import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'

import { toast } from 'sonner'

import {
    Modal,
    Button
} from '../../../components/ui'

import {
    capturarSesionSolicitud,
    validarSesionSolicitud
} from '../../../api/axiosClient'

import {
    crearPagoSchema,
    pagoDefaultValues
} from '../schemas/pagosSchema'

import {
    useRegistrarPago,
    useVerificarOperacionPago
} from '../hooks/usePagoMutations'

import {
    PAGOS_QUERY_KEYS
} from '../hooks/usePagos'

import {
    guardarOperacionPendiente,
    eliminarOperacionPendiente,
    ejecutarConBloqueoOperacion,
    validarOperacionActual
} from '../utils/pagoOperacionStorage'

import {
    aCentavos,
    aTexto,
    PAGOS_REGISTRO_QA_MODE
} from '../utils/pagoOperacionUtils'

import {
    formatMonto,
    formatMetodoPago
} from '../utils/pagoFormatters'

import {
    obtenerErrorPago
} from '../utils/pagoErrors'


import {
    useAuth
} from '../../../hooks/useAuth'

import {
    obtenerFechaColombia
} from '../../caja/utils/cajaConfig'

import {
    esIdCajaValido
} from '../../caja/utils/cajaValidations'

import {
    useBloqueoContable
} from '../../cierres/hooks/useBloqueoContable'

import {
    BloqueoContableAlert
} from '../../cierres/components/BloqueoContableAlert'

import {
    verificarJornadaPago
} from '../utils/verificarJornadaPago'




export const PagoFormModal = ({
    cuota,
    usuarioId,
    operacionRecuperada = null,
    onClose
}) => {

    const queryClient = useQueryClient()

    const {

        usuario,

        sessionId

    } = useAuth()


    const registroMutation = useRegistrarPago()

    const verificacionMutation =
        useVerificarOperacionPago()

    const operacionRef = useRef(operacionRecuperada)

    const procesandoRef = useRef(false)

    const resueltaRef = useRef(false)

    const [operacion, setOperacion] =
        useState(operacionRecuperada)

    const [procesando, setProcesando] =
        useState(false)

    const [pagoConfirmado, setPagoConfirmado] =
        useState(null)

    const [mensaje, setMensaje] =
        useState(null)

    const [estadoRemoto, setEstadoRemoto] =
        useState(null)

    const [operacionDescartada, setOperacionDescartada] =
        useState(false)

    const saldo = cuota?.saldo_pendiente ?? '0.00'

    // ==========================================
    // CONTEXTO CONTABLE DEL PAGO
    // ==========================================

    const fechaOperacion = obtenerFechaColombia()


    const rutaId = esIdCajaValido(cuota?.ruta_id)

        ? Number(cuota.ruta_id)

        : null


    const sesionValida = Boolean(

        usuario?.id === usuarioId &&

        sessionId

    )


    // Determinar si estamos registrando
    // una operación nueva

    const esPagoNuevo = Boolean(

        cuota &&

        !operacion &&

        !operacionRecuperada &&

        !pagoConfirmado &&

        !operacionDescartada

    )


    // ==========================================
    // BLOQUEO CONTABLE
    // ==========================================

    const bloqueoPago = useBloqueoContable({

        usuarioId,

        sessionId,

        rutaId,

        fecha: fechaOperacion,

        alcance: 'dia',

        enabled: Boolean(

            esPagoNuevo &&

            sesionValida &&

            rutaId &&

            cuota?.ruta_activa === true &&

            RECUPERACION_DISPONIBLE &&

            PAGOS_REGISTRO_QA_MODE

        )

    })


    // ==========================================
    // DISPONIBILIDAD DE REGISTRO
    // ==========================================

    const puedeRegistrarPagoNuevo = Boolean(

        esPagoNuevo &&

        sesionValida &&

        rutaId &&

        cuota?.ruta_activa === true &&

        RECUPERACION_DISPONIBLE &&

        PAGOS_REGISTRO_QA_MODE &&

        bloqueoPago.permitido &&

        !procesando

    )

    const {

        register,
        handleSubmit,
        setValue,
        control,

        formState: {
            errors
        }

    } = useForm({

        resolver: zodResolver(
            crearPagoSchema(saldo)
        ),

        defaultValues: pagoDefaultValues

    })

    const monto = useWatch({
        control,
        name: 'monto'
    })

    const montoCentavos = aCentavos(monto)

    const saldoCentavos = aCentavos(saldo)

    const saldoResultante = (

        montoCentavos !== null &&
        saldoCentavos !== null &&
        montoCentavos > 0n &&
        montoCentavos <= saldoCentavos

    ) ? aTexto(saldoCentavos - montoCentavos) : null


    const handleClose = () => {

        if (procesandoRef.current) return

        onClose()

    }



    const actualizarConsultas = () => {

        void queryClient.invalidateQueries({
            queryKey: PAGOS_QUERY_KEYS.all
        }).catch(console.error)

        void queryClient.invalidateQueries({
            queryKey: ['creditos']
        }).catch(console.error)

        void queryClient.invalidateQueries({
            queryKey: ['clientes']
        }).catch(console.error)

        void queryClient.invalidateQueries({
            queryKey: ['caja']
        }).catch(console.error)

    }


    const confirmarResolucion = (
        operacionActual,
        sesionOriginal,
        estado
    ) => {

        if (
            !['descartada', 'desactualizada'].includes(
                estado
            )
        ) {

            throw new Error(
                'El estado de resolución no es válido.'
            )

        }

        validarSesionSolicitud(sesionOriginal)

        validarOperacionActual(operacionActual)

        eliminarOperacionPendiente(
            operacionActual
        )

        resueltaRef.current = true

        setOperacionDescartada(true)

        setEstadoRemoto(estado)

        actualizarConsultas()

        toast.success(

            estado === 'desactualizada'

                ? 'Operación anterior resuelta. Consulta el saldo actualizado.'

                : 'Operación descartada correctamente.'

        )

    }


    const confirmarResultado = (
        pago,
        operacionActual,
        sesionOriginal
    ) => {

        validarSesionSolicitud(sesionOriginal)

        validarOperacionActual(operacionActual)

        resueltaRef.current = true

        setPagoConfirmado(pago)

        try {

            eliminarOperacionPendiente(
                operacionActual
            )

        } catch {

            setMensaje(
                'El pago está confirmado, pero no fue posible limpiar el registro local.'
            )

        }

        toast.success(
            'Pago confirmado correctamente.'
        )

        actualizarConsultas()

    }


    const ejecutarOperacion = async (
        tipo,
        datos = null
    ) => {

        if (
            procesandoRef.current ||
            resueltaRef.current ||
            !RECUPERACION_DISPONIBLE
        ) return

        if (
            tipo === 'registrar' &&
            !PAGOS_REGISTRO_QA_MODE
        ) return

        procesandoRef.current = true

        setProcesando(true)
        setMensaje(null)

        try {

            const sesionOriginal =
                capturarSesionSolicitud(usuarioId)

            await ejecutarConBloqueoOperacion(

                usuarioId,

                async () => {

                    validarSesionSolicitud(sesionOriginal)

                    let actual = operacionRef.current


                    if (!actual) {


                        // ==========================================
                        // VALIDACIÓN DE NUEVO PAGO
                        // ==========================================

                        if (

                            tipo !== 'registrar' ||

                            !datos ||

                            cuota?.ruta_activa !== true

                        ) {

                            throw new Error(

                                'No existe una operación válida.'

                            )

                        }


                        if (

                            !esPagoNuevo ||

                            !sesionValida ||

                            !rutaId

                        ) {

                            setMensaje(

                                'No fue posible identificar la ruta o la sesión del pago.'

                            )

                            return

                        }


                        // ==========================================
                        // VERIFICACIÓN CONTABLE PREVIA
                        // ==========================================

                        const estadoJornada =
                            await verificarJornadaPago({

                                rutaId,

                                fecha: fechaOperacion,

                                refetch: bloqueoPago.refetch

                            })


                        // Verificar que continúa siendo
                        // la misma sesión autenticada

                        validarSesionSolicitud(sesionOriginal)


                        if (estadoJornada === 'CERRADA') {

                            setMensaje(

                                'La jornada está cerrada. No es posible registrar nuevos pagos para esta ruta.'

                            )

                            return

                        }


                        if (estadoJornada === 'CAMBIO_FECHA') {

                            setMensaje(

                                'La fecha ha cambiado. Cierra el formulario y consulta nuevamente la cuota.'

                            )

                            return

                        }


                        if (estadoJornada !== 'ABIERTA') {

                            setMensaje(

                                'No fue posible verificar el estado contable de la jornada. Intenta nuevamente.'

                            )

                            return

                        }


                        // ==========================================
                        // CREAR OPERACIÓN PENDIENTE
                        // ==========================================

                        actual = guardarOperacionPendiente({

                            usuarioId,

                            idempotencyKey:
                                crypto.randomUUID(),

                            datos

                        })


                        operacionRef.current = actual

                        setOperacion(actual)

                    }

                    if (actual.usuarioId !== usuarioId) {

                        throw new Error(
                            'La operación pertenece a otro usuario.'
                        )

                    }

                    validarOperacionActual(actual)

                    if (tipo === 'verificar') {

                        const resultado =
                            await verificacionMutation
                                .mutateAsync({

                                    ...actual,

                                    sesionEsperada: sesionOriginal

                                })

                        validarSesionSolicitud(sesionOriginal)

                        validarOperacionActual(actual)

                        setEstadoRemoto(
                            resultado.estado
                        )

                        switch (resultado.estado) {

                            case 'registrada':

                                confirmarResultado(
                                    resultado.pago,
                                    actual,
                                    sesionOriginal
                                )

                                return

                            case 'descartada':
                            case 'desactualizada':

                                confirmarResolucion(
                                    actual,
                                    sesionOriginal,
                                    resultado.estado
                                )

                                return

                            case 'rechazada':

                                setMensaje(
                                    'La operación fue rechazada y requiere resolución administrativa.'
                                )

                                return

                            case 'pendiente':

                                setMensaje(
                                    'La operación existe en el servidor y todavía está pendiente.'
                                )

                                return

                            case 'no_verificable':

                                setMensaje(
                                    actual.version === 1
                                        ? 'La operación antigua no pudo confirmarse. Se conservarán sus datos originales.'
                                        : 'No fue posible confirmar el pago. Puedes verificar nuevamente o reintentar con el mismo UUID.'
                                )

                                return

                            default:

                                throw new Error(
                                    'Estado de recuperación desconocido.'
                                )

                        }

                    }

                    if (actual.version !== 2) {

                        throw new Error(
                            'Esta operación antigua solo puede verificarse.'
                        )

                    }

                    if (
                        [
                            'rechazada',
                            'descartada',
                            'desactualizada'
                        ].includes(estadoRemoto)
                    ) {

                        throw new Error(
                            'Esta operación no puede volver a ejecutarse.'
                        )

                    }

                    const resultado =
                        await registroMutation
                            .mutateAsync({

                                ...actual,

                                sesionEsperada: sesionOriginal

                            })

                    confirmarResultado(
                        resultado.pago,
                        actual,
                        sesionOriginal
                    )

                }

            )

        } catch (error) {

            const codigo =
                error.response?.data?.codigo

            switch (codigo) {

                case 'SALDO_DESACTUALIZADO':
                case 'OPERACION_DESACTUALIZADA':

                    setEstadoRemoto('desactualizada')

                    setMensaje(
                        'El saldo cambió. Verifica la operación antes de registrar un nuevo pago.'
                    )

                    break

                case 'OPERACION_RECHAZADA':

                    setEstadoRemoto('rechazada')

                    setMensaje(
                        'La operación requiere revisión administrativa.'
                    )

                    break

                case 'OPERACION_DESCARTADA':

                    setEstadoRemoto('descartada')

                    setMensaje(
                        'La operación fue descartada. Verifica su resolución.'
                    )

                    break



                case 'DIA_CERRADO':

                    setMensaje(

                        'La jornada fue cerrada. Verifica el estado de la operación antes de intentar registrar otro pago.'

                    )


                    void queryClient.invalidateQueries({

                        queryKey: ['cierres']

                    })


                    void queryClient.invalidateQueries({

                        queryKey: ['caja']

                    })


                    break

                default:

                    setMensaje(
                        obtenerErrorPago(error)
                    )

            }

        } finally {

            procesandoRef.current = false

            setProcesando(false)

        }

    }


    const onSubmit = valores => {


        if (!puedeRegistrarPagoNuevo) {

            return

        }


        if (fechaOperacion !== obtenerFechaColombia()) {

            setMensaje(

                'La fecha ha cambiado. Cierra el formulario y consulta nuevamente la cuota.'

            )

            return

        }


        const centavos =
            aCentavos(valores.monto)


        const saldoEsperado =
            aCentavos(saldo)


        if (

            centavos === null ||

            saldoEsperado === null ||

            centavos <= 0n ||

            centavos > saldoEsperado

        ) {

            return

        }


        return ejecutarOperacion('registrar', {

            cuota_id: cuota.cuota_id,

            monto: aTexto(centavos),

            metodo_pago: valores.metodo_pago,

            saldo_esperado: aTexto(
                saldoEsperado
            )

        })

    }


    return (

        <Modal
            open={true}
            onClose={handleClose}
            title={
                pagoConfirmado
                    ? 'Pago confirmado'
                    : operacionDescartada
                        ? 'Operación resuelta'
                        : operacion
                            ? 'Recuperar operación'
                            : 'Registrar pago'
            }
            description="Consulta y confirma los datos del pago."
            isSubmitting={procesando}
        >

            <div className="space-y-4">

                {pagoConfirmado ? (

                    <div className="
                        rounded-control border border-success/30
                        bg-success/5 p-4 space-y-2
                    ">

                        <p className="font-semibold text-success">
                            Pago confirmado correctamente
                        </p>

                        <p className="text-sm">
                            Pago #{pagoConfirmado.id}
                        </p>

                        <p className="text-lg font-semibold">
                            {formatMonto(pagoConfirmado.monto)}
                        </p>

                    </div>

                ) : operacionDescartada ? (

                    <div className="
        rounded-control border border-success/30
        bg-success/5 p-4 space-y-2
    ">

                        <p className="font-semibold text-success">

                            {estadoRemoto === 'desactualizada'

                                ? 'Saldo desactualizado resuelto'

                                : 'Operación descartada correctamente'

                            }

                        </p>

                        <p className="text-sm">

                            {estadoRemoto === 'desactualizada'

                                ? 'El saldo original cambió. Cierra este formulario y consulta nuevamente la cuota.'

                                : 'El servidor confirmó el descarte definitivo de esta operación.'

                            }

                        </p>

                        <p className="text-xs text-muted">

                            No se registró ningún pago mediante
                            esta operación.

                        </p>

                    </div>
                ) : operacion ? (

                    <div className="
        rounded-control border border-warning/30
        bg-warning/5 p-4 space-y-2
    ">

                        <p className="font-semibold text-warning">

                            {({

                                rechazada:
                                    'Operación rechazada',

                                descartada:
                                    'Descarte pendiente de verificar',

                                desactualizada:
                                    'Saldo desactualizado pendiente de verificar'

                            })[estadoRemoto] ?? 'Operación pendiente'}

                        </p>

                        <p className="text-sm">
                            Cuota ID: {operacion.datos.cuota_id}
                        </p>

                        <p className="text-sm">
                            Monto: {formatMonto(operacion.datos.monto)}
                        </p>

                        <p className="text-sm">
                            Método: {formatMetodoPago(
                                operacion.datos.metodo_pago
                            )}
                        </p>

                        {operacion.version === 2 && (

                            <p className="text-sm">

                                Saldo original: {

                                    formatMonto(
                                        operacion.datos.saldo_esperado
                                    )

                                }

                            </p>

                        )}

                        {operacion.version === 1 && (

                            <p className="text-xs text-warning">

                                Operación histórica. Solo permite
                                verificar su resultado.

                            </p>

                        )}

                        <p className="text-xs text-muted">
                            Los datos originales no pueden modificarse.
                        </p>

                    </div>

                ) : (

                    <form
                        id="pago-form"
                        onSubmit={event => handleSubmit(onSubmit)(event)}
                        className="space-y-4"
                    >

                        {/* Restricción contable de la jornada */}

                        {esPagoNuevo && (

                            <BloqueoContableAlert

                                bloqueo={bloqueoPago}

                                fechaOperacion={fechaOperacion}

                                operacion="registrar nuevos pagos"

                            />

                        )}


                        {/* Ruta no disponible */}

                        {esPagoNuevo && !rutaId && (

                            <div

                                role="alert"

                                className="
            rounded-control
            border border-danger/20
            bg-danger/5
            p-3
            text-sm text-danger
        "

                            >

                                No fue posible identificar la ruta
                                correspondiente a esta cuota.

                            </div>

                        )}


                        {/* Verificación en curso */}

                        {esPagoNuevo &&

                            bloqueoPago.verificando &&

                            !bloqueoPago.bloqueado && (

                                <p

                                    role="status"

                                    className="
                text-sm text-muted
            "

                                >

                                    Verificando el estado contable
                                    de la jornada...

                                </p>

                            )}


                        <div className="
                            rounded-control border border-border
                            bg-slate-50 p-4 space-y-3
                        ">

                            <div>

                                <p className="font-semibold">
                                    {cuota.cliente}
                                </p>

                                <p className="text-xs text-muted">
                                    Crédito #{cuota.credito_id}
                                    {' · '}
                                    Cuota #{cuota.numero_cuota}
                                </p>

                            </div>

                            <div className="flex justify-between text-sm">
                                <span>Valor de la cuota</span>
                                <span>{formatMonto(cuota.valor)}</span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span>Total abonado</span>
                                <span className="text-success">
                                    {formatMonto(cuota.total_pagado)}
                                </span>
                            </div>

                            <div className="
                                flex justify-between
                                border-t border-border pt-3
                            ">
                                <span>Saldo pendiente</span>
                                <strong className="text-primary">
                                    {formatMonto(saldo)}
                                </strong>
                            </div>

                        </div>

                        <div className="space-y-2">

                            <div className="
                                flex flex-wrap items-center
                                justify-between gap-2
                            ">

                                <label
                                    htmlFor="pago-monto"
                                    className="text-sm font-medium"
                                >
                                    Monto del pago
                                </label>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={!puedeRegistrarPagoNuevo}
                                    onClick={() => setValue(
                                        'monto',
                                        saldo,
                                        {
                                            shouldValidate: true
                                        }
                                    )}
                                >
                                    Pagar saldo completo
                                </Button>

                            </div>

                            <input
                                id="pago-monto"
                                type="text"
                                inputMode="decimal"
                                placeholder="Ej. 20000"
                                disabled={!puedeRegistrarPagoNuevo}
                                {...register('monto')}
                                className="
                                    w-full rounded-control
                                    border border-border
                                    px-3 py-2 text-sm
                                    focus:outline-primary
                                "
                            />

                            {errors.monto && (

                                <p className="text-xs text-danger">
                                    {errors.monto.message}
                                </p>

                            )}

                        </div>

                        <div className="space-y-2">

                            <label
                                htmlFor="pago-metodo"
                                className="text-sm font-medium"
                            >
                                Método de pago
                            </label>

                            <select
                                id="pago-metodo"
                                disabled={!puedeRegistrarPagoNuevo}
                                {...register('metodo_pago')}
                                className="
                                    w-full rounded-control
                                    border border-border
                                    bg-surface px-3 py-2 text-sm
                                "
                            >

                                <option value="efectivo">
                                    Efectivo
                                </option>

                                <option value="transferencia">
                                    Transferencia
                                </option>

                                <option value="otro">
                                    Otro
                                </option>

                            </select>

                            {errors.metodo_pago && (

                                <p className="text-xs text-danger">
                                    {errors.metodo_pago.message}
                                </p>

                            )}

                        </div>

                        {saldoResultante !== null && (

                            <div className="
                                flex justify-between
                                rounded-control bg-slate-50 p-3
                                text-sm
                            ">

                                <span>
                                    {saldoResultante === '0.00' ? 'Pago completo de la cuota' : 'Abono parcial'}
                                    <span className="block text-xs text-muted">Saldo después del pago</span>
                                </span>

                                <strong>
                                    {formatMonto(saldoResultante)}
                                </strong>

                            </div>

                        )}

                    </form>

                )}

                {mensaje && (

                    <div
                        role="alert"
                        className="
                            rounded-control border border-warning/30
                            bg-warning/5 p-3 text-sm text-warning
                        "
                    >
                        {mensaje}
                    </div>

                )}

                <footer className="
    flex flex-wrap justify-end gap-2
    border-t border-border pt-4
">

                    <Button
                        variant="secondary"
                        disabled={procesando}
                        onClick={handleClose}
                    >

                        {pagoConfirmado || operacionDescartada

                            ? 'Cerrar'

                            : operacion

                                ? 'Resolver más tarde'

                                : 'Cancelar'

                        }

                    </Button>


                    {!pagoConfirmado &&
                        !operacionDescartada &&
                        operacion && (

                            <>

                                <Button
                                    variant="secondary"
                                    disabled={procesando || !sesionValida || !RECUPERACION_DISPONIBLE}
                                    onClick={() =>
                                        ejecutarOperacion('verificar')
                                    }
                                >

                                    Verificar operación

                                </Button>


                                {operacion.version === 2 &&
                                    ![
                                        'rechazada',
                                        'descartada',
                                        'desactualizada'
                                    ].includes(estadoRemoto) && (

                                        <Button
                                            disabled={
                                                procesando ||
                                                !sesionValida ||
                                                !PAGOS_REGISTRO_QA_MODE
                                            }
                                            onClick={() =>
                                                ejecutarOperacion('registrar')
                                            }
                                        >

                                            Reintentar mismo pago

                                        </Button>

                                    )}

                            </>

                        )}


                    {!pagoConfirmado &&
                        !operacionDescartada &&
                        !operacion && (

                            <Button

                                type="button"

                                disabled={!puedeRegistrarPagoNuevo}

                                loading={procesando}

                                onClick={event =>
                                    handleSubmit(onSubmit)(event)
                                }

                            >

                                {procesando

                                    ? 'Procesando...'

                                    : 'Confirmar pago'

                                }

                            </Button>

                        )}

                </footer>

            </div>

        </Modal>

    )

}
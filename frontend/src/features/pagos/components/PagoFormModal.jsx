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
    validarIdentidadSolicitud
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


export const PagoFormModal = ({
    cuota,
    usuarioId,
    operacionRecuperada = null,
    onClose
}) => {

    const queryClient = useQueryClient()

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

    const saldo = cuota?.saldo_pendiente ?? '0.00'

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


    const confirmarResultado = async (
        pago,
        operacionActual,
        tokenOriginal
    ) => {

        if (
            validarIdentidadSolicitud(usuarioId) !==
            tokenOriginal
        ) {

            throw new Error(
                'La sesión cambió durante la operación.'
            )

        }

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

        toast.success('Pago confirmado correctamente.')

        await Promise.allSettled([

            queryClient.invalidateQueries({
                queryKey: PAGOS_QUERY_KEYS.all
            }),

            queryClient.invalidateQueries({
                queryKey: ['creditos']
            }),

            queryClient.invalidateQueries({
                queryKey: ['clientes']
            })

        ])

    }


    const ejecutarOperacion = async (
        tipo,
        datos = null
    ) => {

        if (
            procesandoRef.current ||
            resueltaRef.current ||
            !PAGOS_REGISTRO_QA_MODE
        ) return

        procesandoRef.current = true

        setProcesando(true)
        setMensaje(null)

        try {

            const tokenOriginal =
                validarIdentidadSolicitud(usuarioId)

            await ejecutarConBloqueoOperacion(

                usuarioId,

                async () => {

                    if (
                        validarIdentidadSolicitud(usuarioId) !==
                        tokenOriginal
                    ) {

                        throw new Error(
                            'La sesión cambió.'
                        )

                    }

                    let actual = operacionRef.current

                    if (!actual) {

                        if (
                            tipo !== 'registrar' ||
                            !datos ||
                            cuota?.ruta_activa !== true
                        ) {

                            throw new Error(
                                'No existe una operación válida.'
                            )

                        }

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
                                .mutateAsync(actual)

                        if (
                            resultado.estado ===
                            'no_verificable'
                        ) {

                            setMensaje(
                                'No fue posible confirmar el pago. La operación original se conservará.'
                            )

                            return

                        }

                        await confirmarResultado(
                            resultado.pago,
                            actual,
                            tokenOriginal
                        )

                    } else {

                        const resultado =
                            await registroMutation
                                .mutateAsync(actual)

                        await confirmarResultado(
                            resultado.pago,
                            actual,
                            tokenOriginal
                        )

                    }

                }

            )

        } catch (error) {

            setMensaje(
                obtenerErrorPago(error)
            )

        } finally {

            procesandoRef.current = false

            setProcesando(false)

        }

    }


    const onSubmit = valores => {

        const centavos = aCentavos(valores.monto)

        if (centavos === null) return

        return ejecutarOperacion('registrar', {

            cuota_id: cuota.cuota_id,

            monto: aTexto(centavos),

            metodo_pago: valores.metodo_pago

        })

    }


    return (

        <Modal
            open={true}
            onClose={handleClose}
            title={
                pagoConfirmado
                    ? 'Pago confirmado'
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

                ) : operacion ? (

                    <div className="
                        rounded-control border border-warning/30
                        bg-warning/5 p-4 space-y-2
                    ">

                        <p className="font-semibold text-warning">
                            Operación pendiente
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
                                    disabled={procesando}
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
                                disabled={procesando}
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
                                disabled={procesando}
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

                                <span>Saldo después del pago</span>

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

                        {pagoConfirmado
                            ? 'Cerrar'
                            : operacion
                                ? 'Resolver más tarde'
                                : 'Cancelar'}

                    </Button>

                    {!pagoConfirmado && operacion && (

                        <>

                            <Button
                                variant="secondary"
                                disabled={
                                    procesando ||
                                    !PAGOS_REGISTRO_QA_MODE
                                }
                                onClick={() =>
                                    ejecutarOperacion('verificar')
                                }
                            >
                                Verificar operación
                            </Button>

                            <Button
                                disabled={
                                    procesando ||
                                    !PAGOS_REGISTRO_QA_MODE
                                }
                                onClick={() =>
                                    ejecutarOperacion('registrar')
                                }
                            >
                                Reintentar mismo pago
                            </Button>

                        </>

                    )}

                    {!pagoConfirmado && !operacion && (

                        <Button
                            type="button"
                            disabled={
                                procesando ||
                                !PAGOS_REGISTRO_QA_MODE
                            }
                            onClick={event => handleSubmit(onSubmit)(event)}
                        >
                            Confirmar pago
                        </Button>

                    )}

                </footer>

            </div>

        </Modal>

    )

}
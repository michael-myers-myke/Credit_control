import { useRef, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'

import { AlertTriangle } from 'lucide-react'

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
    useDescartarOperacionPago
} from '../hooks/usePagoMutations'

import {
    PAGOS_QUERY_KEYS
} from '../hooks/usePagos'

import {
    UUID_V4_REGEX,
    METODOS_PAGO,
    esIdValido,
    sonDatosPagoValidos,
    sonDatosOperacionValidos,
    PAGOS_REGISTRO_QA_MODE,
    aCentavos,
    aTexto
} from '../utils/pagoOperacionUtils'

import {
    formatMonto,
    formatMetodoPago
} from '../utils/pagoFormatters'


const INPUT_CLASS = `
    w-full rounded-control border border-border
    bg-surface px-3 py-2 text-sm
    focus:outline-primary
`


const DATOS_HISTORICOS_INICIALES = {

    usuarioId: '',
    idempotencyKey: '',
    cuotaId: '',
    monto: '',
    metodoPago: 'efectivo'

}


const convertirId = valor => {

    if (!/^\d+$/.test(valor)) {
        return null
    }

    const id = Number(valor)

    return esIdValido(id) ? id : null

}


export const OperacionDescarteModal = ({
    administradorId,
    operacion = null,
    onClose
}) => {

    const queryClient = useQueryClient()

    const mutation = useDescartarOperacionPago()

    const procesandoRef = useRef(false)

    const [procesando, setProcesando] =
        useState(false)

    const [motivo, setMotivo] =
        useState('')

    const [mensaje, setMensaje] =
        useState(null)

    const [confirmado, setConfirmado] =
        useState(false)

    const [historico, setHistorico] =
        useState(DATOS_HISTORICOS_INICIALES)

    const esHistorica = operacion === null


    const actualizarCampo = (campo, valor) => {

        setHistorico(actual => ({

            ...actual,

            [campo]: valor

        }))

        setConfirmado(false)

        setMensaje(null)

    }


    const handleClose = () => {

        if (procesandoRef.current) return

        onClose()

    }


    const construirOperacion = () => {

        if (!esHistorica) {

            if (
                !['pendiente', 'rechazada'].includes(
                    operacion.estado
                )
            ) {

                throw new Error(
                    'Esta operación no admite descarte.'
                )

            }

            return {

                version:
                    operacion.saldo_esperado == null
                        ? 1
                        : 2,

                usuarioId:
                    operacion.usuario_id,

                idempotencyKey:
                    operacion.idempotency_key,

                datos: {

                    cuota_id:
                        operacion.cuota_id,

                    monto:
                        operacion.monto,

                    metodo_pago:
                        operacion.metodo_pago,

                    saldo_esperado:
                        operacion.saldo_esperado ?? null

                }

            }

        }


        const centavos =
            aCentavos(historico.monto.trim())

        if (
            centavos === null ||
            centavos <= 0n
        ) {

            throw new Error(
                'El monto original no es válido.'
            )

        }


        return {

            version: 1,

            usuarioId:
                convertirId(historico.usuarioId),

            idempotencyKey:
                historico.idempotencyKey
                    .trim()
                    .toLowerCase(),

            datos: {

                cuota_id:
                    convertirId(historico.cuotaId),

                monto:
                    aTexto(centavos),

                metodo_pago:
                    historico.metodoPago,

                saldo_esperado: null

            }

        }

    }


    const handleSubmit = async event => {

        event.preventDefault()

        if (
            procesandoRef.current ||
            !PAGOS_REGISTRO_QA_MODE
        ) return


        setMensaje(null)

        if (!confirmado) {

            setMensaje(
                'Debes confirmar los datos originales.'
            )

            return

        }


        if (
            motivo.trim().length < 10 ||
            motivo.trim().length > 500
        ) {

            setMensaje(
                'El motivo debe contener entre 10 y 500 caracteres.'
            )

            return

        }


        procesandoRef.current = true

        setProcesando(true)


        try {

            const sesionOriginal =
                capturarSesionSolicitud(
                    administradorId
                )

            const operacionOriginal =
                construirOperacion()


            if (
                !esIdValido(
                    operacionOriginal.usuarioId
                ) ||

                !UUID_V4_REGEX.test(
                    operacionOriginal.idempotencyKey
                ) ||

                !sonDatosPagoValidos(
                    operacionOriginal.datos
                ) ||

                (
                    operacionOriginal.version === 2 &&
                    !sonDatosOperacionValidos(
                        operacionOriginal.datos
                    )
                )
            ) {

                throw new Error(
                    'Los datos originales no son válidos.'
                )

            }


            await mutation.mutateAsync({

                administradorId,

                operacion: operacionOriginal,

                motivo: motivo.trim(),

                sesionEsperada: sesionOriginal

            })


            validarSesionSolicitud(
                sesionOriginal
            )


            void queryClient.invalidateQueries({

                queryKey:
                    PAGOS_QUERY_KEYS.all

            }).catch(console.error)


            toast.success(
                'Operación descartada correctamente.'
            )

            onClose()

        } catch (error) {

            setMensaje(

                error.response?.data?.message ??

                error.message ??

                'No fue posible confirmar el descarte.'

            )

        } finally {

            procesandoRef.current = false

            setProcesando(false)

        }

    }


    return (

        <Modal

            open={true}

            onClose={handleClose}

            title={
                esHistorica
                    ? 'Resolver operación histórica'
                    : 'Resolver operación'
            }

            description="Confirma los datos originales de la operación."

            isSubmitting={procesando}

        >

            <form
                onSubmit={handleSubmit}
                className="space-y-4"
            >

                {esHistorica ? (

                    <div className="space-y-3">

                        <div className="space-y-1">

                            <label
                                htmlFor="historico-usuario"
                                className="text-sm font-medium"
                            >
                                ID del usuario propietario
                            </label>

                            <input
                                id="historico-usuario"
                                className={INPUT_CLASS}
                                inputMode="numeric"
                                value={historico.usuarioId}
                                disabled={procesando}
                                required
                                onChange={event =>
                                    actualizarCampo(
                                        'usuarioId',
                                        event.target.value
                                    )
                                }
                            />

                        </div>


                        <div className="space-y-1">

                            <label
                                htmlFor="historico-uuid"
                                className="text-sm font-medium"
                            >
                                UUID de la operación
                            </label>

                            <input
                                id="historico-uuid"
                                className={INPUT_CLASS}
                                value={historico.idempotencyKey}
                                disabled={procesando}
                                required
                                maxLength={36}
                                onChange={event =>
                                    actualizarCampo(
                                        'idempotencyKey',
                                        event.target.value
                                    )
                                }
                            />

                        </div>


                        <div className="space-y-1">

                            <label
                                htmlFor="historico-cuota"
                                className="text-sm font-medium"
                            >
                                ID de la cuota
                            </label>

                            <input
                                id="historico-cuota"
                                className={INPUT_CLASS}
                                inputMode="numeric"
                                value={historico.cuotaId}
                                disabled={procesando}
                                required
                                onChange={event =>
                                    actualizarCampo(
                                        'cuotaId',
                                        event.target.value
                                    )
                                }
                            />

                        </div>


                        <div className="space-y-1">

                            <label
                                htmlFor="historico-monto"
                                className="text-sm font-medium"
                            >
                                Monto original
                            </label>

                            <input
                                id="historico-monto"
                                className={INPUT_CLASS}
                                inputMode="decimal"
                                value={historico.monto}
                                disabled={procesando}
                                required
                                onChange={event =>
                                    actualizarCampo(
                                        'monto',
                                        event.target.value
                                    )
                                }
                            />

                        </div>


                        <div className="space-y-1">

                            <label
                                htmlFor="historico-metodo"
                                className="text-sm font-medium"
                            >
                                Método original
                            </label>

                            <select
                                id="historico-metodo"
                                className={INPUT_CLASS}
                                value={historico.metodoPago}
                                disabled={procesando}
                                onChange={event =>
                                    actualizarCampo(
                                        'metodoPago',
                                        event.target.value
                                    )
                                }
                            >

                                {METODOS_PAGO.map(metodo => (

                                    <option
                                        key={metodo}
                                        value={metodo}
                                    >
                                        {formatMetodoPago(metodo)}
                                    </option>

                                ))}

                            </select>

                        </div>

                    </div>

                ) : (

                    <div className="
                        rounded-control border border-border
                        bg-slate-50 p-4 space-y-2 text-sm
                    ">

                        <p>
                            Operación #{operacion.id}
                        </p>

                        <p>
                            Usuario #{operacion.usuario_id}
                        </p>

                        <p>
                            Cuota #{operacion.cuota_id}
                        </p>

                        <p>
                            Monto: {formatMonto(operacion.monto)}
                        </p>

                        <p>
                            Método: {
                                formatMetodoPago(
                                    operacion.metodo_pago
                                )
                            }
                        </p>

                        <p>
                            Saldo esperado: {

                                operacion.saldo_esperado == null

                                    ? 'No disponible'

                                    : formatMonto(
                                        operacion.saldo_esperado
                                    )

                            }
                        </p>

                        <p className="break-all text-xs text-muted">
                            UUID: {operacion.idempotency_key}
                        </p>

                    </div>

                )}


                <div className="
                    flex items-start gap-3 rounded-control
                    border border-warning/30
                    bg-warning/5 p-3 text-warning
                ">

                    <AlertTriangle
                        size={20}
                        className="shrink-0"
                    />

                    <div className="space-y-1 text-sm">

                        <p className="font-medium">
                            Resolución definitiva
                        </p>

                        <p>
                            Esta acción no elimina pagos ni modifica
                            los saldos financieros.
                        </p>

                        {esHistorica && (

                            <p>
                                Contrasta los datos con el registro
                                original antes de continuar.
                            </p>

                        )}

                    </div>

                </div>


                <div className="space-y-2">

                    <label
                        htmlFor="descarte-motivo"
                        className="text-sm font-medium"
                    >
                        Motivo de resolución
                    </label>

                    <textarea
                        id="descarte-motivo"
                        className={INPUT_CLASS}
                        rows={4}
                        value={motivo}
                        disabled={procesando}
                        minLength={10}
                        maxLength={500}
                        required
                        onChange={event =>
                            setMotivo(event.target.value)
                        }
                    />

                    <p className="text-right text-xs text-muted">
                        {motivo.length}/500
                    </p>

                </div>


                <label className="
                    flex items-start gap-2 text-sm
                ">

                    <input
                        type="checkbox"
                        checked={confirmado}
                        disabled={procesando}
                        onChange={event =>
                            setConfirmado(event.target.checked)
                        }
                        className="mt-1 accent-primary"
                    />

                    Confirmo que he contrastado los datos
                    originales y autorizo el descarte.

                </label>


                {mensaje && (

                    <div
                        role="alert"
                        className="
                            rounded-control border border-danger/30
                            bg-danger/5 p-3 text-sm text-danger
                        "
                    >

                        {mensaje}

                    </div>

                )}


                <footer className="
                    flex justify-end gap-2
                    border-t border-border pt-4
                ">

                    <Button
                        type="button"
                        variant="secondary"
                        disabled={procesando}
                        onClick={handleClose}
                    >
                        Cancelar
                    </Button>

                    <Button
                        type="submit"
                        variant="danger"
                        disabled={
                            procesando ||
                            !confirmado ||
                            !PAGOS_REGISTRO_QA_MODE ||
                            motivo.trim().length < 10 ||
                            motivo.trim().length > 500
                        }
                    >

                        {procesando
                            ? 'Resolviendo...'
                            : 'Confirmar descarte'
                        }

                    </Button>

                </footer>

            </form>

        </Modal>

    )

}
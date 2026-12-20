
import { useRef, useState } from 'react'

import { TriangleAlert } from 'lucide-react'

import { Button } from '../../../components/ui'

import {
    formatMonto
} from '../utils/creditoFormatters'

import {
    obtenerMensajeErrorCredito
} from '../utils/creditoErrors'

import {
    useAnularCredito
} from '../hooks/useCreditoMutations'

import {
    useAuth
} from '../../../hooks/useAuth'

import {
    useBloqueoContable
} from '../../cierres/hooks/useBloqueoContable'

import {
    BloqueoContableAlert
} from '../../cierres/components/BloqueoContableAlert'

import {
    fechaAnulacion,
    validarCierreCredito
} from '../utils/cierresCredito'





const TIPOS_ANULACION = [

    {
        value: 'error_registro',

        label: 'Error de registro',

        description:
            'El crédito fue registrado incorrectamente y no se realizó el desembolso.'
    },

    {
        value: 'devolucion_completa',

        label: 'Devolución completa',

        description:
            'El capital desembolsado fue devuelto en su totalidad.'
    }

]


export const CreditoAnulacionForm = ({
    credito,
    usuarioId,
    onCancel,
    onSuccess,
    onVerificar,
    onBusyChange
}) => {

    const { sessionId } = useAuth()

    const [
        verificandoCierre,
        setVerificandoCierre
    ] = useState(false)

    const [tipo, setTipo] = useState('')

    const [motivo, setMotivo] = useState('')

    const [confirmado, setConfirmado] =
        useState(false)

    const [error, setError] = useState(null)

    const [requiereVerificacion, setRequiereVerificacion] =
        useState(false)


    const submittingRef = useRef(false)

    const resueltoRef = useRef(false)


    const mutation = useAnularCredito()


    const motivoValido =
        motivo.trim().length >= 10 &&
        motivo.trim().length <= 500


    const tipoValido = TIPOS_ANULACION.some(
        item => item.value === tipo
    )


    // ==========================================
    // PROTECCIÓN DE CIERRES CONTABLES
    // ==========================================

    const fechaContable = fechaAnulacion(

        tipo,

        credito?.fecha_desembolso

    )


    const verificarCierreAnulacion =

        tipoValido &&

        !requiereVerificacion &&

        Boolean(fechaContable)


    const bloqueoAnulacion = useBloqueoContable({

        usuarioId,

        sessionId,

        rutaId: credito?.ruta_id,

        fecha: fechaContable,

        alcance: 'desde',

        enabled: verificarCierreAnulacion

    })


    const isBusy =

        mutation.isPending ||

        verificandoCierre


    const bloquearFormulario =
        isBusy || requiereVerificacion


    const puedeConfirmar =

        tipoValido &&

        motivoValido &&

        confirmado &&

        !bloquearFormulario &&

        Boolean(fechaContable) &&

        bloqueoAnulacion.permitido


    const handleSubmit = async event => {

        event.preventDefault()

        if (
            !puedeConfirmar ||
            submittingRef.current ||
            resueltoRef.current
        ) return


        submittingRef.current = true

        onBusyChange?.(true)

        setError(null)

        setVerificandoCierre(true)


        try {

            // Validar antes de enviar la anulación.

            try {

                await validarCierreCredito(

                    bloqueoAnulacion,

                    credito.ruta_id,

                    fechaContable,

                    tipo

                )

            } catch (errorContable) {

                setError(

                    errorContable?.message ||

                    'No fue posible validar los cierres contables.'

                )

                setConfirmado(false)

                return

            }


            const resultado =
                await mutation.mutateAsync({

                    creditoId: credito.id,

                    usuarioId,

                    motivo: motivo.trim(),

                    tipoCancelacion: tipo

                })


            resueltoRef.current = true

            await onSuccess(resultado)

        } catch (errorSolicitud) {

            const status =
                errorSolicitud?.response?.status


            setError(
                obtenerMensajeErrorCredito(
                    errorSolicitud
                )
            )


            // Ante resultados inciertos o conflictos,
            // consultar antes de volver a intentar.
            if (
                !errorSolicitud?.response ||
                status >= 500 ||
                [401, 403, 404, 409].includes(status)
            ) {

                setRequiereVerificacion(true)

            }

        } finally {

            submittingRef.current = false

            setVerificandoCierre(false)

            onBusyChange?.(false)

        }

    }


    return (

        <form
            onSubmit={handleSubmit}
            className="space-y-4"
        >

            {/* Advertencia */}
            <div className="
                rounded-card border border-danger/20
                bg-danger/5 p-4
            ">

                <div className="
                    flex items-start gap-3
                ">

                    <TriangleAlert
                        size={22}
                        className="shrink-0 text-danger"
                    />

                    <div>

                        <h3 className="
                            text-sm font-semibold
                            text-danger
                        ">

                            Anular crédito #{credito.id}

                        </h3>

                        <p className="
                            mt-2 text-sm text-muted
                        ">

                            Esta operación modifica el
                            estado del crédito y su
                            contabilización. El historial
                            permanecerá disponible.

                        </p>

                        <p className="
                            mt-2 text-sm font-medium
                            text-text
                        ">

                            Capital: {
                                formatMonto(credito.monto)
                            }

                        </p>

                    </div>

                </div>

            </div>


            {/* Tipo de anulación */}
            <fieldset
                disabled={bloquearFormulario}
                className="space-y-2"
            >

                <legend className="
                    mb-2 text-sm font-medium
                ">

                    Tipo de anulación

                </legend>

                {TIPOS_ANULACION.map(item => (

                    <label
                        key={item.value}
                        className={`
                            flex items-start gap-3
                            rounded-control border p-3
                            cursor-pointer
                            ${tipo === item.value
                                ? 'border-primary bg-primary/5'
                                : 'border-border'
                            }
                        `}
                    >

                        <input
                            type="radio"
                            name="tipo_cancelacion"
                            value={item.value}
                            checked={tipo === item.value}
                            onChange={() => {

                                setTipo(item.value)

                                setConfirmado(false)

                            }}
                            className="
                                mt-1 accent-primary
                            "
                        />

                        <span>

                            <span className="
                                block text-sm font-medium
                            ">

                                {item.label}

                            </span>

                            <span className="
                                mt-1 block text-xs
                                text-muted
                            ">

                                {item.description}

                            </span>

                        </span>

                    </label>

                ))}

            </fieldset>


            {/* Motivo */}
            <div>

                <label
                    htmlFor="motivo-anulacion"
                    className="
                        block mb-2
                        text-sm font-medium
                    "
                >

                    Motivo de anulación

                </label>

                <textarea
                    id="motivo-anulacion"
                    value={motivo}
                    onChange={event => {

                        setMotivo(event.target.value)

                        setConfirmado(false)

                    }}
                    disabled={bloquearFormulario}
                    maxLength={500}
                    rows={4}
                    placeholder="Describe el motivo de la anulación..."
                    className="
                        w-full rounded-control
                        border border-border
                        bg-surface p-3 text-sm
                        outline-none resize-y
                        focus:border-primary
                        disabled:opacity-60
                    "
                />

                <div className="
                    mt-1 flex flex-wrap
                    justify-between gap-2
                    text-xs text-muted
                ">

                    <span>

                        Mínimo 10 caracteres

                    </span>

                    <span>

                        {motivo.length}/500

                    </span>

                </div>

            </div>


            {/* Protección de cierres contables */}

            {verificarCierreAnulacion && (

                <BloqueoContableAlert

                    bloqueo={bloqueoAnulacion}

                    fechaOperacion={fechaContable}

                    operacion="anular este crédito"

                />

            )}


            {/* Confirmación explícita */}
            <label className="
                flex items-start gap-3
                rounded-control border
                border-border p-3
            ">

                <input
                    type="checkbox"
                    checked={confirmado}
                    onChange={event =>
                        setConfirmado(
                            event.target.checked
                        )
                    }
                    disabled={bloquearFormulario}
                    className="
                        mt-1 accent-primary
                    "
                />

                <span className="text-sm">

                    Confirmo que he revisado la
                    información y que el tipo de
                    anulación corresponde a lo ocurrido.

                </span>

            </label>


            {/* Error */}
            {error && (

                <div
                    role="alert"
                    className="
                        rounded-control
                        border border-danger/20
                        bg-danger/5 p-3
                        text-sm text-danger
                    "
                >

                    {error}

                    {requiereVerificacion && (

                        <p className="mt-2">

                            Consulta nuevamente el crédito
                            antes de intentar otra anulación.

                        </p>

                    )}

                </div>

            )}


            {/* Acciones */}
            <div className="
                flex flex-wrap justify-end
                gap-2 border-t border-border pt-4
            ">

                <Button
                    type="button"
                    variant="secondary"
                    disabled={isBusy}
                    onClick={onCancel}
                >

                    Volver al detalle

                </Button>

                {requiereVerificacion ? (

                    <Button
                        type="button"
                        disabled={isBusy}
                        onClick={onVerificar}
                    >

                        Consultar estado actual

                    </Button>

                ) : (

                    <Button
                        type="submit"
                        variant="danger"
                        loading={isBusy}
                        disabled={!puedeConfirmar}
                    >

                        Confirmar anulación

                    </Button>

                )}

            </div>

        </form>

    )

}

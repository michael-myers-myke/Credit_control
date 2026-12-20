import {

    useRef,

    useState

} from 'react'

import {
    toast
} from 'sonner'

import {

    capturarSesionSolicitud,

    validarSesionSolicitud

} from '../../../api/axiosClient'

import {

    Button,

    Modal

} from '../../../components/ui'

import {
    useAuth
} from '../../../hooks/useAuth'

import {
    motivoSchema
} from '../schemas/gastosSchema'

import {
    GASTOS_REGISTRO_QA_MODE
} from '../utils/gastoConfig'

import {
    gastoError
} from '../utils/gastoErrors'

import {
    formatMonto,
    formatFecha
} from '../utils/gastoFormatters'

import {

    useAnularGasto,

    useInvalidarGastos

} from '../hooks/useGastoMutations'

import {
    useBloqueoContable
} from '../../cierres/hooks/useBloqueoContable'

import {
    BloqueoContableAlert
} from '../../cierres/components/BloqueoContableAlert'

import {
    verificarCierresGasto
} from '../utils/verificarCierreGasto'


// ==========================================
// MODAL DE ANULACIÓN
// ==========================================

export const GastoAnulacionModal = ({

    administradorId,

    gasto,

    onClose

}) => {


    // ==========================================
    // SESIÓN
    // ==========================================

    const {

        usuario,

        sessionId

    } = useAuth()


    // ==========================================
    // ESTADOS
    // ==========================================

    const [motivo, setMotivo] =
        useState('')

    const [error, setError] =
        useState('')

    const [ocupado, setOcupado] =
        useState(false)

    const [resultadoIncierto, setResultadoIncierto] =
        useState(false)

    const lock = useRef(false)


    // ==========================================
    // MUTACIONES
    // ==========================================

    const mutation = useAnularGasto()

    const invalidar = useInvalidarGastos()


    // ==========================================
    // VALIDAR CONTEXTO
    // ==========================================

    const rutaId = Number(gasto?.ruta_id)

    const fechaGasto = gasto?.fecha


    const autorizado = Boolean(

        usuario?.rol === 'admin' &&

        usuario?.id === administradorId &&

        sessionId

    )


    const contextoValido = Boolean(

        gasto &&

        gasto.estado === 'vigente' &&

        Number.isInteger(rutaId) &&

        rutaId > 0 &&

        fechaGasto

    )


    // ==========================================
    // RESTRICCIONES CONTABLES
    // ==========================================

    const bloqueoAnulacion = useBloqueoContable({

        usuarioId: administradorId,

        sessionId,

        rutaId,

        fecha: fechaGasto,

        alcance: 'desde',

        enabled: Boolean(

            autorizado &&

            contextoValido &&

            GASTOS_REGISTRO_QA_MODE

        )

    })


    const puedeAnular = Boolean(

        autorizado &&

        contextoValido &&

        GASTOS_REGISTRO_QA_MODE &&

        bloqueoAnulacion.permitido &&

        !resultadoIncierto &&

        !ocupado

    )


    // ==========================================
    // CERRAR MODAL
    // ==========================================

    const cerrarModal = () => {

        if (lock.current || ocupado) {

            return

        }

        onClose()

    }


    // ==========================================
    // CONFIRMAR ANULACIÓN
    // ==========================================

    const submit = async event => {

        event.preventDefault()


        if (

            lock.current ||

            !puedeAnular

        ) {

            return

        }


        const parsed = motivoSchema.safeParse(
            motivo
        )


        if (!parsed.success) {

            setError(
                parsed.error.issues[0].message
            )

            return

        }


        lock.current = true

        setOcupado(true)

        setError('')


        let envioIniciado = false


        try {


            // Capturar sesión original

            const sesion =
                capturarSesionSolicitud(
                    administradorId
                )


            if (sesion.sessionId !== sessionId) {

                setError(

                    'La sesión ha cambiado. Vuelve a consultar el gasto.'

                )

                return

            }


            // ==========================================
            // VERIFICAR CIERRES ACTUALIZADOS
            // ==========================================

            const estadoContable =
                await verificarCierresGasto({

                    tipo: 'anulacion',

                    rutaId,

                    fecha: fechaGasto,

                    refetch: bloqueoAnulacion.refetch

                })


            validarSesionSolicitud(sesion)


            if (estadoContable === 'BLOQUEADO') {

                setError(

                    'Existen cierres contables vigentes que impiden anular este gasto.'

                )

                return

            }


            if (estadoContable !== 'PERMITIDO') {

                setError(

                    'No fue posible verificar el estado contable de la ruta.'

                )

                return

            }


            // ==========================================
            // REGISTRAR ANULACIÓN
            // ==========================================

            envioIniciado = true


            await mutation.mutateAsync({

                administradorId,

                gasto,

                motivo: parsed.data,

                sesion

            })


            validarSesionSolicitud(sesion)


            void invalidar()


            toast.success(

                'Gasto anulado correctamente.'

            )


            onClose()


        } catch (err) {


            if (!envioIniciado) {

                setError(

                    'No fue posible verificar la información antes de anular el gasto.'

                )

                return

            }


            const status = err?.response?.status


            const incierto =

                !status ||

                status === 408 ||

                status >= 500


            if (incierto) {

                setResultadoIncierto(true)

                setError(

                    'No fue posible confirmar la anulación. Cierra el formulario y verifica el historial antes de intentar nuevamente.'

                )

            } else {

                setError(

                    gastoError(err) +

                    ' Actualiza el historial y comprueba el estado antes de repetir.'

                )

            }


            void invalidar()


        } finally {

            lock.current = false

            setOcupado(false)

        }

    }


    // ==========================================
    // INTERFAZ
    // ==========================================

    if (!gasto) return null


    return (

        <Modal

            open

            title="Anular gasto"

            description="La anulación conserva el registro original y su auditoría."

            onClose={cerrarModal}

            isSubmitting={ocupado}

        >

            <form

                onSubmit={submit}

                className="space-y-4"

            >


                {/* Información del gasto */}

                <div className="
                    rounded-card
                    border border-border
                    bg-background
                    p-4 space-y-3
                ">

                    <p className="
                        text-sm font-semibold text-text
                    ">

                        Gasto #{gasto.id}

                    </p>


                    <p className="
                        text-sm text-muted
                        break-words
                    ">

                        {gasto.descripcion}

                    </p>


                    <div className="
                        flex items-center
                        justify-between gap-3
                        text-sm
                    ">

                        <span className="text-muted">

                            Fecha del gasto

                        </span>

                        <span className="
                            font-medium text-text
                        ">

                            {formatFecha(gasto.fecha)}

                        </span>

                    </div>


                    <div className="
                        flex items-center
                        justify-between gap-3
                    ">

                        <span className="
                            text-sm text-muted
                        ">

                            Monto

                        </span>

                        <strong className="
                            text-lg text-danger
                            tabular-nums
                            break-words
                        ">

                            {formatMonto(gasto.monto)}

                        </strong>

                    </div>

                </div>


                {/* Alerta contable */}

                <BloqueoContableAlert

                    bloqueo={bloqueoAnulacion}

                    fechaOperacion={fechaGasto}

                    operacion="anular este gasto"

                />


                {/* Verificación en curso */}

                {bloqueoAnulacion.verificando && (

                    <p
                        role="status"
                        className="text-sm text-muted"
                    >

                        Verificando cierres contables...

                    </p>

                )}


                {/* Contexto no disponible */}

                {(!autorizado || !contextoValido) && (

                    <p
                        role="alert"
                        className="text-sm text-danger"
                    >

                        No se encuentra disponible la
                        anulación de este gasto.

                    </p>

                )}


                {/* Motivo de anulación */}

                <label className="
                    block text-sm
                    font-medium text-text
                ">

                    Motivo de anulación

                    <textarea

                        required

                        maxLength={500}

                        value={motivo}

                        disabled={

                            ocupado ||

                            resultadoIncierto ||

                            bloqueoAnulacion.bloqueado ||

                            !autorizado ||

                            !contextoValido

                        }

                        onChange={event =>
                            setMotivo(event.target.value)
                        }

                        rows={4}

                        placeholder="Describe el motivo de la anulación"

                        className="
                            block mt-2 w-full
                            rounded-control
                            border border-border
                            p-3 bg-surface
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                        "

                    />

                </label>


                {/* Mensaje de error */}

                {error && (

                    <p

                        role="alert"

                        className="
                            text-sm text-danger
                        "

                    >

                        {error}

                    </p>

                )}


                {/* Botones */}

                <div className="
                    flex flex-col-reverse
                    sm:flex-row
                    justify-end gap-3
                ">

                    <Button

                        variant="secondary"

                        onClick={cerrarModal}

                        disabled={ocupado}

                    >

                        {resultadoIncierto

                            ? 'Cerrar y revisar historial'

                            : 'Cancelar'

                        }

                    </Button>


                    {!resultadoIncierto && (

                        <Button

                            variant="danger"

                            type="submit"

                            loading={ocupado}

                            disabled={!puedeAnular}

                        >

                            {ocupado

                                ? 'Procesando...'

                                : 'Confirmar anulación'

                            }

                        </Button>

                    )}

                </div>

            </form>

        </Modal>

    )

}
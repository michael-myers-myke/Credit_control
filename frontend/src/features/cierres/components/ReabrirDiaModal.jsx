import {

    useRef,

    useState

} from 'react'

import {

    Route,

    CalendarDays,

    Wallet,

    UserRound,

    Clock3,

    RotateCcw,

    AlertTriangle,

    RefreshCw

} from 'lucide-react'

import {
    toast
} from 'sonner'

import {

    Modal,

    Button

} from '../../../components/ui'

import {
    obtenerCierres
} from '../api/cierresApi'

import {
    useReabrirDia
} from '../hooks/useCierreMutations'

import {

    formatMontoCierre,

    formatFechaCierre,

    formatFechaHoraCierre

} from '../utils/cierreFormatters'

import {

    obtenerEstadoCierre

} from '../utils/cierreConfig'

import {

    evaluarReapertura,

    puedeReabrirPorRol

} from '../utils/cierrePermissions'

import {

    obtenerErrorCierre,

    esResultadoInciertoCierre

} from '../utils/cierreErros'

import {
    CierreEstadoBadge
} from './CierreEstadoBadge'


// ==========================================
// MODAL DE REAPERTURA
// ==========================================

export const ReabrirDiaModal = ({

    cierre,

    cierres,

    usuarioId,

    rol,

    sessionId,

    onClose,

    onActualizar

}) => {


    // ==========================================
    // ESTADOS
    // ==========================================

    const [confirmado, setConfirmado] =
        useState(false)

    const [verificando, setVerificando] =
        useState(false)

    const [errorGeneral, setErrorGeneral] =
        useState('')

    const [bloqueado, setBloqueado] =
        useState(false)

    const [evaluacionActual, setEvaluacionActual] =
        useState(null)

    const enviandoRef = useRef(false)


    // ==========================================
    // MUTACIÓN
    // ==========================================

    const mutation = useReabrirDia()


    const procesando =

        verificando ||

        mutation.isPending


    // ==========================================
    // EVALUACIÓN DE PERMISOS
    // ==========================================

    const evaluacionInicial = evaluarReapertura({

        rol,

        cierre,

        cierres

    })


    const evaluacion =

        evaluacionActual ?? evaluacionInicial


    const permitido = Boolean(

        evaluacion.permitido &&

        !bloqueado &&

        puedeReabrirPorRol(rol)

    )


    // ==========================================
    // CONTROL DE CIERRE DEL MODAL
    // ==========================================

    const cerrarModal = () => {

        if (

            procesando ||

            enviandoRef.current

        ) {

            return

        }

        onClose()

    }


    const revisarJornada = () => {

        if (

            procesando ||

            enviandoRef.current

        ) {

            return

        }

        onClose()

        void onActualizar?.()

    }


    // ==========================================
    // CONFIRMAR REAPERTURA
    // ==========================================

    const confirmarReapertura = async () => {


        if (

            !confirmado ||

            !permitido ||

            procesando ||

            enviandoRef.current

        ) {

            return

        }


        if (!navigator.onLine) {

            setErrorGeneral(

                'Verifica tu conexión antes de reabrir la jornada.'

            )

            return

        }


        enviandoRef.current = true

        setVerificando(true)

        setErrorGeneral('')


        let envioIniciado = false


        try {


            // ==========================================
            // CONSULTAR HISTORIAL ACTUALIZADO
            // ==========================================

            const historialActualizado =
                await obtenerCierres({

                    usuarioId,

                    sessionId,

                    rutaId: Number(cierre.ruta_id)

                })


            // ==========================================
            // VERIFICAR REGLAS DE REAPERTURA
            // ==========================================

            const resultado = evaluarReapertura({

                rol,

                cierre,

                cierres: historialActualizado

            })


            if (!resultado.permitido) {

                setEvaluacionActual(resultado)

                setConfirmado(false)

                setBloqueado(true)

                return

            }


            // ==========================================
            // REGISTRAR REAPERTURA
            // ==========================================

            setVerificando(false)

            envioIniciado = true


            await mutation.mutateAsync({

                datos: {

                    ruta_id: Number(cierre.ruta_id),

                    fecha: cierre.fecha

                },

                cierreId: Number(cierre.id),

                usuarioId,

                sessionId

            })


            // ==========================================
            // OPERACIÓN EXITOSA
            // ==========================================

            toast.success(

                'Jornada reabierta correctamente.'

            )


            onClose()


        } catch (error) {


            setConfirmado(false)


            // Error durante la verificación previa

            if (!envioIniciado) {

                setErrorGeneral(

                    'No fue posible verificar el estado actualizado de la jornada. Intenta nuevamente.'

                )

                return

            }


            // Error durante la operación

            setErrorGeneral(
                obtenerErrorCierre(error)
            )


            const status = error?.response?.status


            if (

                esResultadoInciertoCierre(error) ||

                [401, 403, 404, 409].includes(status)

            ) {

                setBloqueado(true)

            }


        } finally {

            enviandoRef.current = false

            setVerificando(false)

        }

    }


    // ==========================================
    // VALIDACIÓN DE ACCESO
    // ==========================================

    if (!cierre || !puedeReabrirPorRol(rol)) {

        return null

    }


    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <Modal

            open

            title="Reabrir jornada"

            description="Revisa la información del cierre registrado."

            onClose={cerrarModal}

            isSubmitting={procesando}

            size="md"

        >

            <div className="space-y-5">


                {/* Información de la ruta */}

                <div className="
                    flex flex-col
                    sm:flex-row
                    sm:items-center
                    justify-between gap-3
                ">

                    <div className="min-w-0">

                        <div className="
                            flex items-center gap-2
                            font-semibold text-text
                        ">

                            <Route

                                size={18}

                                className="
                                    shrink-0 text-primary
                                "

                                aria-hidden="true"

                            />

                            <span className="break-words">

                                {cierre.ruta}

                            </span>

                        </div>


                        <div className="
                            flex items-center gap-2
                            mt-2
                            text-sm text-muted
                        ">

                            <CalendarDays

                                size={16}

                                aria-hidden="true"

                            />

                            Jornada del{' '}

                            {formatFechaCierre(
                                cierre.fecha
                            )}

                        </div>

                    </div>


                    <div className="
                        self-start sm:self-center
                    ">

                        <CierreEstadoBadge

                            estado={
                                obtenerEstadoCierre(cierre)
                            }

                        />

                    </div>

                </div>


                {/* Saldo final registrado */}

                <div className="
                    flex items-center
                    justify-between gap-4
                    rounded-card
                    border border-primary/20
                    bg-primary/5
                    p-4
                ">

                    <div className="min-w-0">

                        <p className="
                            text-sm text-muted
                        ">

                            Saldo final registrado

                        </p>


                        <p className="
                            mt-1
                            text-2xl
                            font-semibold
                            text-primary
                            tabular-nums
                            break-words
                        ">

                            {formatMontoCierre(
                                cierre.caja_final
                            )}

                        </p>

                    </div>


                    <Wallet

                        size={28}

                        className="
                            shrink-0 text-primary
                        "

                        aria-hidden="true"

                    />

                </div>


                {/* Información del cierre */}

                <dl className="
                    space-y-4 text-sm
                ">


                    {/* Responsable */}

                    <div className="
                        flex flex-col
                        sm:flex-row
                        sm:items-center
                        justify-between
                        gap-1 sm:gap-3
                    ">

                        <dt className="
                            flex items-center
                            gap-2 text-muted
                        ">

                            <UserRound
                                size={16}
                                aria-hidden="true"
                            />

                            Cerrado por

                        </dt>


                        <dd className="
                            font-medium text-text
                            sm:text-right
                            break-words
                        ">

                            {cierre.cerrado_por}

                        </dd>

                    </div>


                    {/* Fecha de registro */}

                    <div className="
                        flex flex-col
                        sm:flex-row
                        sm:items-center
                        justify-between
                        gap-1 sm:gap-3
                    ">

                        <dt className="
                            flex items-center
                            gap-2 text-muted
                        ">

                            <Clock3
                                size={16}
                                aria-hidden="true"
                            />

                            Fecha de cierre

                        </dt>


                        <dd className="
                            font-medium text-text
                            sm:text-right
                        ">

                            {formatFechaHoraCierre(
                                cierre.cerrado_en
                            )}

                        </dd>

                    </div>

                </dl>


                {/* Error de operación */}

                {errorGeneral && (

                    <div

                        role="alert"

                        className="
                            flex items-start gap-3
                            rounded-control
                            border border-danger/20
                            bg-danger/5
                            p-3
                            text-sm text-danger
                        "

                    >

                        <AlertTriangle

                            size={18}

                            className="shrink-0"

                            aria-hidden="true"

                        />

                        <p>

                            {errorGeneral}

                        </p>

                    </div>

                )}


                {/* Reapertura bloqueada */}

                {!evaluacion.permitido && (

                    <section

                        role="alert"

                        className="
                            flex items-start gap-3
                            rounded-control
                            border border-warning/20
                            bg-warning/10
                            p-4
                        "

                    >

                        <AlertTriangle

                            size={20}

                            className="
                                shrink-0 text-warning
                            "

                            aria-hidden="true"

                        />


                        <div className="space-y-2">

                            <h3 className="
                                text-sm
                                font-semibold
                                text-warning
                            ">

                                Reapertura no disponible

                            </h3>


                            <p className="
                                text-sm text-text
                                leading-relaxed
                            ">

                                {evaluacion.mensaje}

                            </p>


                            {evaluacion.cierrePosterior && (

                                <p className="
                                    text-sm text-text
                                    leading-relaxed
                                ">

                                    Debes reabrir primero
                                    la jornada del{' '}

                                    <strong>

                                        {formatFechaCierre(

                                            evaluacion
                                                .cierrePosterior
                                                .fecha

                                        )}

                                    </strong>.

                                </p>

                            )}

                        </div>

                    </section>

                )}


                {/* Advertencia de reapertura */}

                {permitido && (

                    <section className="
                        flex items-start gap-3
                        rounded-control
                        border border-warning/20
                        bg-warning/10
                        p-4
                    ">

                        <AlertTriangle

                            size={20}

                            className="
                                shrink-0 text-warning
                            "

                            aria-hidden="true"

                        />


                        <div className="space-y-2">

                            <h3 className="
                                text-sm font-semibold
                                text-warning
                            ">

                                Advertencia

                            </h3>


                            <p className="
                                text-sm text-text
                                leading-relaxed
                            ">

                                La reapertura permitirá
                                realizar nuevas operaciones
                                sobre esta jornada, sujetas
                                a las reglas del sistema.

                            </p>


                            <p className="
                                text-sm text-text
                                leading-relaxed
                            ">

                                El cierre original permanecerá
                                registrado en el historial y
                                la jornada quedará pendiente
                                de un nuevo cierre.

                            </p>

                        </div>

                    </section>

                )}


                {/* Confirmación explícita */}

                {permitido && (

                    <label className="
                        flex items-start gap-3
                        cursor-pointer
                        select-none
                    ">

                        <input

                            type="checkbox"

                            checked={confirmado}

                            disabled={procesando}

                            onChange={event =>

                                setConfirmado(
                                    event.target.checked
                                )

                            }

                            className="
                                mt-0.5
                                size-5 shrink-0
                                rounded
                                accent-primary
                                cursor-pointer
                                disabled:cursor-not-allowed
                            "

                        />


                        <span className="
                            text-sm text-text
                            leading-relaxed
                        ">

                            Comprendo las consecuencias
                            de esta operación y confirmo
                            que deseo reabrir la jornada.

                        </span>

                    </label>

                )}


                {/* Botones de acción */}

                <div className="
                    flex flex-col-reverse
                    sm:flex-row
                    justify-end gap-3
                    pt-4
                    border-t border-border
                ">

                    {!permitido ? (

                        <Button

                            variant="secondary"

                            onClick={revisarJornada}

                        >

                            <RefreshCw
                                size={16}
                                aria-hidden="true"
                            />

                            Cerrar y actualizar

                        </Button>

                    ) : (

                        <>

                            <Button

                                variant="secondary"

                                onClick={cerrarModal}

                                disabled={procesando}

                            >

                                Cancelar

                            </Button>


                            <Button

                                variant="danger"

                                onClick={confirmarReapertura}

                                loading={procesando}

                                disabled={!confirmado}

                            >

                                {!procesando && (

                                    <RotateCcw

                                        size={16}

                                        aria-hidden="true"

                                    />

                                )}

                                {verificando

                                    ? 'Verificando...'

                                    : mutation.isPending

                                        ? 'Reabriendo...'

                                        : 'Reabrir jornada'

                                }

                            </Button>

                        </>

                    )}

                </div>

            </div>

        </Modal>

    )

}
import {
    useRef,
    useState
} from 'react'

import {

    Route,

    CalendarDays,

    Wallet,

    Lock,

    AlertTriangle,

    ClipboardCheck,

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
    obtenerCaja
} from '../../caja/api/cajaApi'

import {
    obtenerCierres
} from '../api/cierresApi'

import {
    useCerrarDia
} from '../hooks/useCierreMutations'

import {

    formatMontoCierre,

    formatFechaCierre

} from '../utils/cierreFormatters'

import {
    obtenerCierreVigente
} from '../utils/cierreConfig'

import {

    coincidenResumenesCaja,

    coincideCierreRegistrado

} from '../utils/cierreComparacion'

import {

    obtenerErrorCierre,

    esResultadoInciertoCierre

} from '../utils/cierreErros'


// ==========================================
// MODAL DE CIERRE DE JORNADA
// ==========================================

export const CerrarDiaModal = ({

    ruta,

    fecha,

    caja,

    usuarioId,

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

    const [resumen, setResumen] =
        useState(caja)

    const enviandoRef = useRef(false)


    // ==========================================
    // MUTACIÓN
    // ==========================================

    const mutation = useCerrarDia()


    const procesando =

        verificando ||

        mutation.isPending


    const datosDisponibles = Boolean(

        resumen?.dia &&

        resumen?.ruta?.id &&

        Number(resumen.ruta.id) === Number(ruta.id) &&

        resumen.fecha === fecha

    )


    // ==========================================
    // INDICADORES FINANCIEROS
    // ==========================================

    const indicadores = [

        {

            title: 'Saldo inicial',

            value: resumen?.caja_inicial,

            color: 'text-text'

        },

        {

            title: 'Total cobrado',

            value: resumen?.dia?.cobrado,

            color: 'text-success'

        },

        {

            title: 'Total prestado',

            value: resumen?.dia?.prestado,

            color: 'text-info'

        },

        {

            title: 'Total gastos',

            value: resumen?.dia?.gastos,

            color: 'text-danger'

        },

        {

            title: 'Movimientos netos',

            value: resumen?.dia?.movimientos,

            color: 'text-primary'

        }

    ]


    // ==========================================
    // CERRAR MODAL
    // ==========================================

    const cerrarModal = () => {

        if (procesando || enviandoRef.current) {
            return
        }

        onClose()

    }


    // ==========================================
    // CERRAR Y ACTUALIZAR LA JORNADA
    // ==========================================

    const revisarJornada = () => {

        if (procesando || enviandoRef.current) {
            return
        }

        onClose()

        void onActualizar?.()

    }


    // ==========================================
    // CONFIRMAR CIERRE
    // ==========================================

    const confirmarCierre = async () => {


        if (

            !confirmado ||

            !datosDisponibles ||

            procesando ||

            bloqueado ||

            enviandoRef.current

        ) {

            return

        }


        if (!navigator.onLine) {

            setErrorGeneral(

                'Verifica tu conexión antes de cerrar la jornada.'

            )

            return

        }


        enviandoRef.current = true

        setVerificando(true)

        setErrorGeneral('')


        let envioIniciado = false


        try {


            // ==========================================
            // VERIFICAR INFORMACIÓN ACTUALIZADA
            // ==========================================

            const opciones = {

                usuarioId,

                sessionId,

                rutaId: Number(ruta.id),

                fecha

            }


            const [

                cajaActualizada,

                cierresActualizados

            ] = await Promise.all([

                obtenerCaja(opciones),

                obtenerCierres(opciones)

            ])


            // ==========================================
            // VERIFICAR CIERRE EXISTENTE
            // ==========================================

            const cierreExistente =
                obtenerCierreVigente(
                    cierresActualizados
                )


            if (cierreExistente) {

                setConfirmado(false)

                setBloqueado(true)

                setErrorGeneral(

                    'Esta jornada ya cuenta con un cierre vigente. Actualiza la información para consultar el registro.'

                )

                return

            }


            // ==========================================
            // COMPARAR VALORES FINANCIEROS
            // ==========================================

            if (!coincidenResumenesCaja(

                resumen,

                cajaActualizada

            )) {

                setResumen(cajaActualizada)

                setConfirmado(false)

                setErrorGeneral(

                    'Los valores financieros han cambiado. Se ha actualizado el resumen. Revisa nuevamente los importes antes de confirmar.'

                )

                return

            }


            // ==========================================
            // REGISTRAR CIERRE
            // ==========================================

            setVerificando(false)

            envioIniciado = true


            const cierreRegistrado =
                await mutation.mutateAsync({
                    revision: {
                        caja_final: resumen.caja_final,
                        movimientos: resumen.dia.movimientos,
                        cobrado: resumen.dia.cobrado,
                        prestado: resumen.dia.prestado,
                        gastos: resumen.dia.gastos
                    },

                    datos: {

                        ruta_id: Number(ruta.id),

                        fecha

                    },

                    usuarioId,

                    sessionId

                })


            // ==========================================
            // COMPROBAR RESULTADO
            // ==========================================

            if (

                coincideCierreRegistrado(

                    resumen,

                    cierreRegistrado

                )

            ) {

                toast.success(

                    'Jornada cerrada correctamente.'

                )

            } else {

                toast.warning(

                    'El cierre fue registrado con valores diferentes a los revisados. Consulta el detalle del cierre.'

                )

            }


            onClose()


        } catch (error) {


            setConfirmado(false)


            // Fallo durante las consultas previas

            if (!envioIniciado) {

                setErrorGeneral(

                    'No fue posible verificar la información actualizada de la jornada. Intenta nuevamente.'

                )

                return

            }


            // Error durante el registro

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
    // INTERFAZ
    // ==========================================

    return (

        <Modal

            open

            title="Confirmar cierre de jornada"

            description="Revisa los valores financieros antes de continuar."

            onClose={cerrarModal}

            isSubmitting={procesando}

            size="md"

        >

            <div className="space-y-5">


                {/* Ruta y fecha */}

                <div className="
                    rounded-card
                    border border-border
                    bg-background
                    p-4
                    space-y-2
                ">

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

                            {ruta.nombre}

                        </span>

                    </div>


                    <div className="
                        flex items-center gap-2
                        text-sm text-muted
                    ">

                        <CalendarDays
                            size={16}
                            aria-hidden="true"
                        />

                        Jornada del{' '}

                        {formatFechaCierre(fecha)}

                    </div>

                </div>


                {/* Mensaje de error */}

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


                {/* Datos financieros no disponibles */}

                {!datosDisponibles && (

                    <p
                        role="alert"
                        className="text-sm text-danger"
                    >

                        No existe información financiera
                        válida para realizar el cierre.

                    </p>

                )}


                {/* Resumen financiero */}

                {datosDisponibles && (

                    <>

                        <section className="space-y-3">

                            <h3 className="
                                flex items-center gap-2
                                text-sm font-semibold text-text
                            ">

                                <ClipboardCheck

                                    size={18}

                                    className="text-primary"

                                    aria-hidden="true"

                                />

                                Resumen financiero

                            </h3>


                            <dl className="
                                divide-y divide-border
                            ">

                                {indicadores.map(({

                                    title,

                                    value,

                                    color

                                }) => (

                                    <div

                                        key={title}

                                        className="
                                            flex items-center
                                            justify-between
                                            gap-3 py-2.5
                                        "

                                    >

                                        <dt className="
                                            text-sm text-muted
                                        ">

                                            {title}

                                        </dt>


                                        <dd className={`
                                            min-w-0
                                            text-right
                                            text-sm font-semibold
                                            tabular-nums
                                            break-words
                                            ${color}
                                        `}>

                                            {formatMontoCierre(
                                                value
                                            )}

                                        </dd>

                                    </div>

                                ))}

                            </dl>

                        </section>


                        {/* Saldo final */}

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

                                    Saldo final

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
                                        resumen.caja_final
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

                    </>

                )}


                {/* Advertencia */}

                {!bloqueado && datosDisponibles && (

                    <div className="
                        flex items-start gap-3
                        rounded-control
                        border border-warning/20
                        bg-warning/10
                        p-3
                    ">

                        <AlertTriangle

                            size={18}

                            className="
                                shrink-0 mt-0.5
                                text-warning
                            "

                            aria-hidden="true"

                        />

                        <div className="space-y-1">

                            <p className="
                                text-sm font-semibold
                                text-warning
                            ">

                                Importante

                            </p>

                            <p className="
                                text-sm text-text
                                leading-relaxed
                            ">

                                Al cerrar la jornada se
                                registrarán los valores
                                financieros correspondientes.
                                Solo un administrador podrá
                                solicitar su reapertura.

                            </p>

                        </div>

                    </div>

                )}


                {/* Confirmación explícita */}

                {!bloqueado && datosDisponibles && (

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
                                size-5
                                shrink-0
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

                            Confirmo que he revisado los
                            valores financieros de esta
                            jornada y deseo realizar el cierre.

                        </span>

                    </label>

                )}


                {/* Acciones */}

                <div className="
                    flex flex-col-reverse
                    sm:flex-row
                    justify-end gap-3
                    pt-4
                    border-t border-border
                ">

                    {bloqueado || !datosDisponibles ? (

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

                                onClick={confirmarCierre}

                                loading={procesando}

                                disabled={
                                    !confirmado ||
                                    !datosDisponibles
                                }

                            >

                                {!procesando && (

                                    <Lock
                                        size={16}
                                        aria-hidden="true"
                                    />

                                )}

                                {verificando

                                    ? 'Verificando...'

                                    : mutation.isPending

                                        ? 'Cerrando jornada...'

                                        : 'Confirmar cierre'

                                }

                            </Button>

                        </>

                    )}

                </div>

            </div>

        </Modal>

    )

}
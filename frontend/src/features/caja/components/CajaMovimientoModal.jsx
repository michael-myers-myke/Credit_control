import {
    useRef,
    useState
} from 'react'

import {
    useForm
} from 'react-hook-form'

import {
    zodResolver
} from '@hookform/resolvers/zod'

import {
    Wallet,
    Route,
    AlertTriangle,
    ArrowRight,
    Check
} from 'lucide-react'

import {
    toast
} from 'sonner'

import {
    Button,
    Modal
} from '../../../components/ui'

import {
    cajaMovimientoSchema
} from '../Schemas/cajaSchema'

import {
    useRegistrarMovimientoCaja
} from '../hooks/useCajaMutations'

import {
    TIPOS_MOVIMIENTO,
    TIPOS_MOVIMIENTO_MANUAL,
    obtenerFechaColombia
} from '../utils/cajaConfig'

import {
    formatMontoCaja
} from '../utils/cajaFormatters'

import {
    calcularSaldoProyectado
} from '../utils/cajaDinero'

import {
    obtenerErrorCaja,
    esResultadoInciertoCaja
} from '../utils/cajaErrors'


export const CajaMovimientoModal = ({

    ruta,

    saldo,

    fecha,
    historico = false,

    usuarioId,

    sessionId,

    registroHabilitado = false,

    onClose

}) => {


    // ==========================================
    // ESTADOS
    // ==========================================

    const [confirmacion, setConfirmacion] =
        useState(null)

    const [errorGeneral, setErrorGeneral] =
        useState('')

    const [resultadoIncierto, setResultadoIncierto] =
        useState(false)

    const enviandoRef = useRef(false)


    // ==========================================
    // MUTACIÓN
    // ==========================================

    const mutation = useRegistrarMovimientoCaja()


    // ==========================================
    // FORMULARIO
    // ==========================================

    const {

        register,

        handleSubmit,

        setError,

        formState: {
            errors
        }

    } = useForm({

        resolver: zodResolver(cajaMovimientoSchema),

        mode: 'onBlur',

        defaultValues: {

            ruta_id: Number(ruta.id),

            tipo: '',

            monto: '',

            descripcion: ''

        }

    })


    // ==========================================
    // ESTILOS
    // ==========================================

    const inputClass = `
        w-full
        min-h-11
        px-3 py-2
        rounded-control
        border border-border
        bg-surface
        text-sm text-text
        transition-colors
        focus:outline-none
        focus:ring-2
        focus:ring-primary/20
        focus:border-primary
        disabled:opacity-50
    `


    // ==========================================
    // REVISAR MOVIMIENTO
    // ==========================================

    const revisarMovimiento = datos => {

        setErrorGeneral('')

        if (historico && (datos.tipo === 'retiro' || !datos.descripcion?.trim())) {
            setErrorGeneral('Para un ingreso histórico indica el motivo. No se permiten retiros.')
            return
        }

        if (!historico && fecha !== obtenerFechaColombia()) {

            setErrorGeneral(
                'Solo puedes registrar movimientos en la fecha actual.'
            )

            return

        }

        const saldoProyectado =
            calcularSaldoProyectado({

                saldo,

                monto: datos.monto,

                tipo: datos.tipo

            })

        if (saldoProyectado === null) {

            setErrorGeneral(
                'No fue posible calcular el saldo proyectado.'
            )

            return

        }


        // Validación preventiva de retiro

        if (
            datos.tipo === 'retiro' &&
            saldoProyectado.startsWith('-')
        ) {

            setError('monto', {

                type: 'manual',

                message: 'El retiro supera el saldo disponible.'

            })

            return

        }


        setConfirmacion({

            datos,

            saldoActual: saldo,

            saldoProyectado

        })

    }


    // ==========================================
    // EDITAR MOVIMIENTO
    // ==========================================

    const editarMovimiento = () => {

        if (
            mutation.isPending ||
            resultadoIncierto
        ) {
            return
        }

        setConfirmacion(null)

        setErrorGeneral('')

        mutation.reset()

    }


    // ==========================================
    // CONFIRMAR REGISTRO
    // ==========================================

    const confirmarMovimiento = async () => {

        if (

            !confirmacion ||

            mutation.isPending ||

            enviandoRef.current ||

            resultadoIncierto

        ) {
            return
        }


        if (!registroHabilitado) {

            setErrorGeneral(
                'La información de caja no está disponible o se está actualizando. Vuelve a verificar los datos antes de confirmar.'
            )

            return

        }


        if (!historico && fecha !== obtenerFechaColombia()) {

            setErrorGeneral(
                'La fecha ha cambiado. Cierra el formulario y consulta la caja de hoy.'
            )

            return

        }


        if (
            String(saldo) !==
            String(confirmacion.saldoActual)
        ) {

            setErrorGeneral(
                'El saldo ha cambiado. Edita y revisa nuevamente el movimiento.'
            )

            return

        }


        enviandoRef.current = true

        setErrorGeneral('')


        try {

            await mutation.mutateAsync({

                datos: confirmacion.datos,
                fechaHistorica: historico ? fecha : undefined,
                revision: { fecha, caja_final: confirmacion.saldoActual },

                usuarioId,

                sessionId

            })

        } catch (error) {

            const mensaje = obtenerErrorCaja(error)

            setErrorGeneral(mensaje)

            if (esResultadoInciertoCaja(error)) {

                setResultadoIncierto(true)

            }

            return

        } finally {

            enviandoRef.current = false

        }


        toast.success(
            'Movimiento registrado correctamente'
        )

        onClose()

    }


    // ==========================================
    // CERRAR MODAL
    // ==========================================

    const cerrarModal = () => {

        if (
            mutation.isPending ||
            enviandoRef.current
        ) {
            return
        }

        onClose()

    }


    // ==========================================
    // INFORMACIÓN DE CONFIRMACIÓN
    // ==========================================

    const tipoMovimiento = confirmacion

        ? TIPOS_MOVIMIENTO[
        confirmacion.datos.tipo
        ]

        : null


    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <Modal

            open

            title={
                confirmacion
                    ? 'Confirmar movimiento'
                    : 'Nuevo movimiento'
            }

            description={
                confirmacion
                    ? 'Verifica los datos antes de continuar.'
                    : 'Registra una operación de caja.'
            }

            onClose={cerrarModal}

            isSubmitting={mutation.isPending}

            size="md"

        >

            <div className="space-y-5">


                {historico && (
                    <p className="text-sm font-medium">
                        Ingreso del {fecha}. Indica el motivo y comprueba que estos fondos
                        no estén incluidos en otro movimiento o en la base de apertura.
                    </p>
                )}

                {/* Información de la ruta */}

                <div className="
                    rounded-card
                    border border-primary/20
                    bg-primary/5
                    p-4
                    space-y-3
                ">

                    <div className="
                        flex items-center gap-2
                        text-sm text-primary
                        font-medium
                    ">

                        <Route
                            size={18}
                            aria-hidden="true"
                        />

                        {ruta.nombre}

                    </div>


                    <div className="
                        flex items-center
                        justify-between gap-3
                    ">

                        <div>

                            <p className="
                                text-xs text-muted
                            ">

                                Saldo disponible

                            </p>

                            <p className="
                                mt-1
                                text-2xl
                                font-semibold
                                text-primary
                                tabular-nums
                                break-words
                            ">

                                {formatMontoCaja(saldo)}

                            </p>

                        </div>

                        <Wallet
                            size={28}
                            className="text-primary"
                            aria-hidden="true"
                        />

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


                {/* PASO 1 - FORMULARIO */}

                {!confirmacion && (

                    <form
                        onSubmit={
                            handleSubmit(revisarMovimiento)
                        }
                        className="space-y-4"
                        noValidate
                    >


                        {/* Tipo de movimiento */}

                        <div className="space-y-2">

                            <label
                                htmlFor="caja-tipo"
                                className="
                                    block text-sm
                                    font-medium text-text
                                "
                            >

                                Tipo de movimiento

                                <span className="text-danger">
                                    {' '}*
                                </span>

                            </label>

                            <select

                                id="caja-tipo"

                                {...register('tipo')}

                                aria-invalid={
                                    Boolean(errors.tipo)
                                }

                                className={`
                                    ${inputClass}
                                    ${errors.tipo
                                        ? 'border-danger'
                                        : ''
                                    }
                                `}

                            >

                                <option value="">

                                    Selecciona un movimiento

                                </option>

                                {TIPOS_MOVIMIENTO_MANUAL.filter(opcion => !historico || opcion.value !== 'retiro').map(
                                    opcion => (

                                        <option

                                            key={opcion.value}

                                            value={opcion.value}

                                        >

                                            {opcion.label}

                                        </option>

                                    )
                                )}

                            </select>

                            {errors.tipo && (

                                <p
                                    role="alert"
                                    className="text-xs text-danger"
                                >

                                    {errors.tipo.message}

                                </p>

                            )}

                        </div>


                        {/* Monto */}

                        <div className="space-y-2">

                            <label
                                htmlFor="caja-monto"
                                className="
                                    block text-sm
                                    font-medium text-text
                                "
                            >

                                Monto (COP)

                                <span className="text-danger">
                                    {' '}*
                                </span>

                            </label>

                            <input

                                id="caja-monto"

                                type="text"

                                inputMode="decimal"

                                placeholder="Ej. 500000"

                                autoComplete="off"

                                {...register('monto')}

                                aria-invalid={
                                    Boolean(errors.monto)
                                }

                                className={`
                                    ${inputClass}
                                    ${errors.monto
                                        ? 'border-danger'
                                        : ''
                                    }
                                `}

                            />

                            {errors.monto ? (

                                <p
                                    role="alert"
                                    className="text-xs text-danger"
                                >

                                    {errors.monto.message}

                                </p>

                            ) : (

                                <p className="
                                    text-xs text-muted
                                ">

                                    Ingresa el monto sin
                                    separadores de miles.

                                </p>

                            )}

                        </div>


                        {/* Descripción */}

                        <div className="space-y-2">

                            <label
                                htmlFor="caja-descripcion"
                                className="
                                    block text-sm
                                    font-medium text-text
                                "
                            >

                                Descripción

                                <span className="
                                    ml-1
                                    text-xs
                                    font-normal
                                    text-muted
                                ">

                                    (Opcional)

                                </span>

                            </label>

                            <textarea

                                id="caja-descripcion"

                                rows={3}

                                placeholder="Describe el motivo del movimiento"

                                {...register('descripcion')}

                                className={`
                                    ${inputClass}
                                    resize-y
                                `}

                            />

                            {errors.descripcion && (

                                <p
                                    role="alert"
                                    className="text-xs text-danger"
                                >

                                    {errors.descripcion.message}

                                </p>

                            )}

                        </div>


                        {errors.ruta_id && (

                            <p
                                role="alert"
                                className="text-sm text-danger"
                            >

                                {errors.ruta_id.message}

                            </p>

                        )}


                        {/* Botones del formulario */}

                        <div className="
                            flex flex-col-reverse
                            sm:flex-row
                            justify-end gap-3
                            pt-4
                            border-t border-border
                        ">

                            <Button

                                variant="secondary"

                                onClick={cerrarModal}

                            >

                                Cancelar

                            </Button>

                            <Button type="submit">

                                Revisar movimiento

                                <ArrowRight
                                    size={16}
                                    aria-hidden="true"
                                />

                            </Button>

                        </div>

                    </form>

                )}


                {/* PASO 2 - CONFIRMACIÓN */}

                {confirmacion && (

                    <div className="space-y-5">


                        {/* Resumen de la operación */}

                        <dl className="
                            space-y-4
                            text-sm
                        ">

                            <div className="
                                flex items-center
                                justify-between gap-3
                            ">

                                <dt className="text-muted">

                                    Tipo de movimiento

                                </dt>

                                <dd className={`
                                    font-semibold
                                    ${tipoMovimiento.color}
                                `}>

                                    {tipoMovimiento.label}

                                </dd>

                            </div>


                            <div className="
                                flex items-center
                                justify-between gap-3
                            ">

                                <dt className="text-muted">

                                    Monto

                                </dt>

                                <dd className={`
                                    font-semibold
                                    tabular-nums
                                    ${tipoMovimiento.color}
                                `}>

                                    {tipoMovimiento.signo}

                                    {formatMontoCaja(
                                        confirmacion.datos.monto
                                    )}

                                </dd>

                            </div>


                            {/* Saldo proyectado */}

                            <div className="
                                rounded-control
                                border border-border
                                bg-background
                                p-4
                                space-y-2
                            ">

                                <dt className="
                                    text-sm text-muted
                                ">

                                    Saldo proyectado

                                </dt>

                                <dd className="
                                    text-xl
                                    font-semibold
                                    text-text
                                    tabular-nums
                                    break-words
                                ">

                                    {formatMontoCaja(
                                        confirmacion.saldoProyectado
                                    )}

                                </dd>

                            </div>


                            {/* Descripción */}

                            {confirmacion.datos.descripcion && (

                                <div className="space-y-1">

                                    <dt className="text-muted">

                                        Descripción

                                    </dt>

                                    <dd className="
                                        text-text
                                        break-words
                                        whitespace-pre-wrap
                                    ">

                                        {confirmacion.datos.descripcion}

                                    </dd>

                                </div>

                            )}

                        </dl>


                        {/* Advertencia */}

                        {!resultadoIncierto && (

                            <div className="
                                flex items-start gap-3
                                rounded-control
                                bg-warning/10
                                p-3
                                text-sm text-warning
                            ">

                                <AlertTriangle
                                    size={18}
                                    className="shrink-0"
                                    aria-hidden="true"
                                />

                                <p>

                                    Verifica los datos.
                                    El saldo proyectado es estimado
                                    y el registro será validado
                                    por el servidor.

                                </p>

                            </div>

                        )}


                        {/* Botones de confirmación */}

                        <div className="
                            flex flex-col-reverse
                            sm:flex-row
                            justify-end gap-3
                            pt-4
                            border-t border-border
                        ">

                            {resultadoIncierto ? (

                                <Button

                                    variant="secondary"

                                    onClick={cerrarModal}

                                >

                                    Cerrar y revisar historial

                                </Button>

                            ) : (

                                <>

                                    <Button

                                        variant="secondary"

                                        onClick={editarMovimiento}

                                        disabled={mutation.isPending}

                                    >

                                        Editar

                                    </Button>


                                    <Button

                                        onClick={
                                            confirmarMovimiento
                                        }

                                        loading={mutation.isPending}

                                        disabled={!registroHabilitado}

                                        variant={
                                            confirmacion.datos.tipo
                                                === 'retiro'
                                                ? 'danger'
                                                : 'primary'
                                        }

                                    >

                                        {!mutation.isPending && (

                                            <Check
                                                size={16}
                                                aria-hidden="true"
                                            />

                                        )}

                                        Confirmar registro

                                    </Button>

                                </>

                            )}

                        </div>

                    </div>

                )}

            </div>

        </Modal>

    )

}
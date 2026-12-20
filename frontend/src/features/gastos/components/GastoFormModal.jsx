import { useRef, useState } from 'react'
import {
    CalendarDays,
    Receipt,
    Wallet,
    AlertCircle
} from 'lucide-react'

import { toast } from 'sonner'

import {
    Button,
    Input,
    Select,
    Modal,
    Badge
} from '../../../components/ui'

import {
    validarSesionSolicitud
} from '../../../api/axiosClient'

import {
    CATEGORIAS_GASTOS,
    GASTOS_REGISTRO_QA_MODE,
    hoyColombia,
    aTexto,
    aCentavos,
    conBloqueoOperacion,
    guardarOperacion,
    leerOperacion,
    validarOperacionActual,
    eliminarOperacion
} from '../utils/gastoConfig'

import { gastosSchema } from '../schemas/gastosSchema'

import {
    gastoError,
    mensajeRechazo
} from '../utils/gastoErrors'

import {
    formatMonto,
    formatFecha
} from '../utils/gastoFormatters'

import {
    useRegistrarGasto,
    useVerificarGasto,
    useInvalidarGastos
} from '../hooks/useGastoMutations'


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
    verificarCierresGasto
} from '../utils/verificarCierreGasto'



export const GastoFormModal = ({
    usuarioId,
    rutas = [],
    recuperada,
    onClose
}) => {

    const {

        usuario,

        sessionId

    } = useAuth()

    const [form, setForm] = useState({
        ruta_id: '',
        descripcion: '',
        monto: '',
        categoria: ''
    })

    const [operacion, setOperacion] =
        useState(recuperada ?? null)

    const [vistaRecuperacion, setVistaRecuperacion] =
        useState(Boolean(recuperada))

    const [estado, setEstado] =
        useState(recuperada ? 'sin_verificar' : '')

    const [mensaje, setMensaje] = useState('')
    const [errorRegistro, setErrorRegistro] = useState('')
    const [errors, setErrors] = useState({})
    const [ocupado, setOcupado] = useState(false)

    const bloqueo = useRef(false)

    const registrar = useRegistrarGasto()
    const verificar = useVerificarGasto()
    const invalidar = useInvalidarGastos()

    const cambiar = (campo, valor) => {

        setForm(prev => ({
            ...prev,
            [campo]: valor
        }))

        setErrors(prev => ({
            ...prev,
            [campo]: undefined
        }))
    }


    // ========================================
    // RESOLVER OPERACIÓN
    // ========================================

    const resolver = async (op, sesion) => {

        const resultado = await verificar.mutateAsync({
            operacion: op,
            sesion
        })

        validarSesionSolicitud(sesion)
        validarOperacionActual(op)

        setEstado(resultado.estado)

        if (
            ['registrada', 'descartada']
                .includes(resultado.estado)
        ) {

            eliminarOperacion(op)
            setOperacion(null)

            void invalidar()

            toast.success(
                resultado.estado === 'registrada'
                    ? resultado.acceso_gasto === false
                        ? 'Registro confirmado. Ya no tienes acceso al gasto.'
                        : 'Gasto confirmado correctamente.'
                    : 'Descarte confirmado correctamente.'
            )

            onClose()

        } else if (resultado.estado === 'rechazada') {

            setMensaje(
                mensajeRechazo(
                    resultado.operacion.codigo_rechazo
                ) + ' Requiere revisión administrativa.'
            )

            void invalidar()

        } else if (resultado.estado === 'pendiente') {

            setMensaje(
                'La operación está pendiente de resolución.'
            )

        } else {

            setMensaje(
                'No se pudo verificar el registro. Conserva el UUID y los datos originales.'
            )

        }

        return resultado.estado
    }


    // ========================================
    // ENVIAR OPERACIÓN
    // ========================================

    const enviar = async (op, sesion) => {

        setErrorRegistro('')

        try {

            const resultado = await registrar.mutateAsync({
                operacion: op,
                sesion
            })

            validarSesionSolicitud(sesion)

            eliminarOperacion(op)
            setOperacion(null)

            void invalidar()

            toast.success(
                resultado.reutilizado
                    ? 'Gasto recuperado correctamente.'
                    : 'Gasto registrado correctamente.'
            )

            onClose()

        } catch (error) {

            validarSesionSolicitud(sesion)

            // Conservar el error original del POST.
            setErrorRegistro(gastoError(error))

            try {

                const resultado = await resolver(
                    op,
                    sesion
                )

                if (
                    !['registrada', 'descartada']
                        .includes(resultado)
                ) {
                    setVistaRecuperacion(true)
                }

            } catch (verificacionError) {

                validarSesionSolicitud(sesion)

                setEstado('sin_verificar')

                setMensaje(
                    'No fue posible verificar: ' +
                    gastoError(verificacionError)
                )

                setVistaRecuperacion(true)
            }

            void invalidar()
        }
    }


    // ========================================
    // BLOQUEO DE OPERACIONES
    // ========================================

    const ejecutar = async accion => {

        if (bloqueo.current) return

        bloqueo.current = true
        setOcupado(true)
        setMensaje('')

        try {

            await conBloqueoOperacion(
                usuarioId,
                accion
            )

        } catch (error) {

            setMensaje(gastoError(error))

            try {

                const pendiente =
                    leerOperacion(usuarioId)

                if (pendiente) {
                    setOperacion(pendiente)
                    setEstado('sin_verificar')
                    setVistaRecuperacion(true)
                }

            } catch (storageError) {

                setMensaje(
                    gastoError(error) + ' ' +
                    gastoError(storageError)
                )
            }

        } finally {

            bloqueo.current = false
            setOcupado(false)
        }
    }


    // ========================================
    // REGISTRAR GASTO
    // ========================================

    const handleSubmit = event => {

        event.preventDefault()

        if (
            operacion ||
            ocupado ||
            !GASTOS_REGISTRO_QA_MODE
        ) return

        if (!sesionValida) {

            setMensaje(

                'No fue posible verificar la sesión actual.'

            )

            return

        }


        if (fechaActual !== hoyColombia()) {

            setMensaje(

                'La fecha ha cambiado. Vuelve a revisar los datos del gasto.'

            )

            return

        }

        const resultado = gastosSchema.safeParse({
            ...form,
            fecha_operacion: hoyColombia()
        })

        if (!resultado.success) {

            setErrors(
                Object.fromEntries(
                    resultado.error.issues.map(issue => [
                        issue.path[0],
                        issue.message
                    ])
                )
            )

            return
        }

        const rutaValida = rutas.some(ruta =>
            ruta.id === resultado.data.ruta_id &&
            ruta.activa === true
        )

        if (!rutaValida) {

            setErrors({
                ruta_id: 'Selecciona una ruta activa autorizada.'
            })

            return
        }

        setErrors({})
        setErrorRegistro('')

        void ejecutar(async sesion => {


            // Verificar sesión

            validarSesionSolicitud(sesion)


            // ==========================================
            // IDENTIFICAR OPERACIONES PENDIENTES
            // ==========================================

            const anterior = leerOperacion(usuarioId)


            if (anterior) {

                setOperacion(anterior)

                setEstado('sin_verificar')

                setVistaRecuperacion(true)

                setMensaje(

                    'Existe una operación pendiente de resolución.'

                )

                return

            }


            // ==========================================
            // VERIFICAR DISPONIBILIDAD CONTABLE
            // ==========================================

            if (

                !puedeRegistrarGasto ||

                sesion.sessionId !== sessionId ||

                resultado.data.ruta_id !== rutaId

            ) {

                setMensaje(

                    'No es posible registrar el gasto con la información actual.'

                )

                return

            }


            const estadoContable = await verificarCierresGasto({

                tipo: 'registro',

                rutaId: resultado.data.ruta_id,

                fecha: resultado.data.fecha_operacion,

                refetch: bloqueoGasto.refetch

            })


            // Verificar que la sesión sigue siendo válida

            validarSesionSolicitud(sesion)


            if (estadoContable === 'BLOQUEADO') {

                setMensaje(

                    'Existe un cierre vigente que impide registrar el gasto.'

                )

                return

            }


            if (estadoContable === 'CAMBIO_FECHA') {

                setMensaje(

                    'La fecha ha cambiado. Revisa nuevamente los datos del gasto.'

                )

                return

            }


            if (estadoContable !== 'PERMITIDO') {

                setMensaje(

                    'No fue posible verificar el estado contable de la ruta. Intenta nuevamente.'

                )

                return

            }


            // ==========================================
            // PREPARAR INFORMACIÓN DEL GASTO
            // ==========================================

            const datos = {

                ...resultado.data,

                monto: aTexto(

                    aCentavos(resultado.data.monto)

                )

            }


            // ==========================================
            // GUARDAR OPERACIÓN PENDIENTE
            // ==========================================

            const op = guardarOperacion(

                usuarioId,

                datos

            )


            setOperacion(op)

            setEstado('sin_verificar')


            // Conservar el mecanismo existente de envío

            await enviar(op, sesion)

        })
    }


    // ========================================
    // VERIFICAR Y REINTENTAR
    // ========================================

    const handleVerificar = () => {

        void ejecutar(async sesion => {

            const op = validarOperacionActual(operacion)

            await resolver(op, sesion)
        })
    }

    const handleReintentar = () => {

        void ejecutar(async sesion => {

            if (!GASTOS_REGISTRO_QA_MODE) {

                throw new Error(
                    'Registro QA deshabilitado.'
                )
            }

            const op = validarOperacionActual(operacion)

            const actual = await resolver(op, sesion)

            if (
                ['pendiente', 'no_verificable']
                    .includes(actual)
            ) {

                if (
                    op.datos.fecha_operacion !==
                    hoyColombia()
                ) {

                    setMensaje(
                        'La fecha original ya no corresponde a hoy. Solicita revisión administrativa.'
                    )

                    return
                }

                await enviar(op, sesion)
            }
        })
    }

    const fechaActual = hoyColombia()

    const modoRecuperacion =
        vistaRecuperacion && Boolean(operacion)

    const montoCentavos = aCentavos(form.monto)


    // ==========================================
    // CONTEXTO CONTABLE DEL GASTO
    // ==========================================

    const rutaId = Number(form.ruta_id)


    const rutaSeleccionadaValida = Boolean(

        Number.isInteger(rutaId) &&

        rutaId > 0 &&

        rutas.some(ruta =>

            Number(ruta.id) === rutaId &&

            ruta.activa === true

        )

    )


    const sesionValida = Boolean(

        usuario?.id === usuarioId &&

        sessionId

    )


    const esGastoNuevo = Boolean(

        !operacion &&

        !recuperada &&

        !modoRecuperacion

    )


    // ==========================================
    // CONSULTAR RESTRICCIONES CONTABLES
    // ==========================================

    const bloqueoGasto = useBloqueoContable({

        usuarioId,

        sessionId,

        rutaId,

        fecha: fechaActual,

        alcance: 'desde',

        enabled: Boolean(

            esGastoNuevo &&

            sesionValida &&

            rutaSeleccionadaValida &&

            GASTOS_REGISTRO_QA_MODE

        )

    })


    // ==========================================
    // DISPONIBILIDAD DEL REGISTRO
    // ==========================================

    const puedeRegistrarGasto = Boolean(

        esGastoNuevo &&

        sesionValida &&

        rutaSeleccionadaValida &&

        GASTOS_REGISTRO_QA_MODE &&

        bloqueoGasto.permitido &&

        !ocupado

    )

    const puedeReintentar =
        GASTOS_REGISTRO_QA_MODE &&
        ['pendiente', 'no_verificable'].includes(estado) &&
        operacion?.datos.fecha_operacion === fechaActual


    return (

        <Modal
            open
            size="lg"
            title={
                modoRecuperacion
                    ? 'Recuperar operación de gasto'
                    : 'Registrar nuevo gasto'
            }
            description={
                modoRecuperacion
                    ? 'Consulta el resultado de la operación original.'
                    : 'Registra un gasto operativo de tu ruta.'
            }
            isSubmitting={ocupado}
            onClose={() => {
                if (!bloqueo.current) onClose()
            }}
        >

            {modoRecuperacion ? (

                <div className="space-y-5">

                    <Badge
                        variant={
                            estado === 'rechazada'
                                ? 'danger'
                                : 'warning'
                        }
                    >
                        {estado.replaceAll('_', ' ')}
                    </Badge>

                    {errorRegistro && (

                        <div className="
                            flex items-start gap-3
                            rounded-control border
                            border-red-200 bg-red-50
                            p-4 text-sm text-danger
                        ">

                            <AlertCircle
                                size={20}
                                className="shrink-0"
                            />

                            <div>
                                <p className="font-semibold">
                                    Error de registro
                                </p>

                                <p className="mt-1">
                                    {errorRegistro}
                                </p>
                            </div>

                        </div>
                    )}

                    <div className="
                        rounded-card border border-border
                        bg-background p-4
                    ">

                        <dl className="
                            grid grid-cols-1
                            sm:grid-cols-2 gap-4
                            text-sm
                        ">

                            {[
                                ['Usuario', operacion.usuarioId],
                                ['Ruta ID', operacion.datos.ruta_id],
                                [
                                    'Fecha original',
                                    formatFecha(
                                        operacion.datos.fecha_operacion
                                    )
                                ],
                                [
                                    'Monto',
                                    formatMonto(operacion.datos.monto)
                                ],
                                ['Categoría', operacion.datos.categoria],
                                ['Descripción', operacion.datos.descripcion]

                            ].map(([label, value]) => (

                                <div key={label}>

                                    <dt className="text-muted">
                                        {label}
                                    </dt>

                                    <dd className="
                                        mt-1 font-medium
                                        break-words
                                    ">
                                        {value}
                                    </dd>

                                </div>
                            ))}

                            <div className="sm:col-span-2">

                                <dt className="text-muted">
                                    UUID original
                                </dt>

                                <dd className="
                                    mt-1 font-mono text-xs
                                    break-all select-all
                                ">
                                    {operacion.idempotencyKey}
                                </dd>

                            </div>

                        </dl>

                    </div>

                    {mensaje && (

                        <div
                            role="status"
                            className="
                                rounded-control bg-amber-50
                                p-3 text-sm text-amber-900
                            "
                        >
                            {mensaje}
                        </div>
                    )}

                    <p className="text-xs text-muted">
                        Conserva la operación original hasta
                        confirmar su resolución.
                    </p>

                    <div className="
                        flex flex-wrap justify-end
                        gap-3 border-t border-border pt-4
                    ">

                        <Button
                            variant="secondary"
                            disabled={ocupado}
                            onClick={onClose}
                        >
                            Cerrar
                        </Button>

                        <Button
                            variant="secondary"
                            disabled={ocupado}
                            onClick={handleVerificar}
                        >
                            Verificar
                        </Button>

                        {puedeReintentar && (

                            <Button
                                loading={ocupado}
                                onClick={handleReintentar}
                            >
                                Reintentar mismo UUID
                            </Button>
                        )}

                    </div>

                </div>

            ) : (

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    {/* Fecha automática */}

                    <div className="
                        flex items-center gap-3
                        rounded-card border border-border
                        bg-background p-4
                    ">

                        <div className="
                            flex items-center justify-center
                            size-11 rounded-control
                            bg-primary/10 text-primary
                            shrink-0
                        ">
                            <CalendarDays size={22} />
                        </div>

                        <div className="flex-1">

                            <p className="text-xs text-muted">
                                Fecha de operación
                            </p>

                            <p className="
                                mt-1 font-semibold text-text
                            ">
                                {formatFecha(fechaActual)}
                            </p>

                        </div>

                        <Badge variant="success">
                            Hoy
                        </Badge>

                    </div>


                    {/* Ruta y categoría */}

                    <div className="
                        grid grid-cols-1
                        sm:grid-cols-2 gap-4
                    ">

                        <div>

                            <Select
                                label="Ruta asignada"
                                value={form.ruta_id}
                                disabled={ocupado}
                                onChange={value =>
                                    cambiar('ruta_id', value)
                                }
                                options={[
                                    {
                                        value: '',
                                        label: 'Seleccionar ruta'
                                    },
                                    ...rutas
                                        .filter(r => r.activa === true)
                                        .map(r => ({
                                            value: String(r.id),
                                            label: r.nombre
                                        }))
                                ]}
                            />

                            {errors.ruta_id && (
                                <p className="mt-1 text-xs text-danger">
                                    {errors.ruta_id}
                                </p>
                            )}

                        </div>

                        <div>

                            <Select
                                label="Categoría"
                                value={form.categoria}
                                disabled={ocupado}
                                onChange={value =>
                                    cambiar('categoria', value)
                                }
                                options={[
                                    {
                                        value: '',
                                        label: 'Seleccionar categoría'
                                    },
                                    ...CATEGORIAS_GASTOS.map(c => ({
                                        value: c,
                                        label: c
                                    }))
                                ]}
                            />

                            {errors.categoria && (
                                <p className="mt-1 text-xs text-danger">
                                    {errors.categoria}
                                </p>
                            )}

                        </div>

                    </div>


                    {/* Restricciones contables */}

                    {esGastoNuevo &&

                        rutaSeleccionadaValida && (

                            <BloqueoContableAlert

                                bloqueo={bloqueoGasto}

                                fechaOperacion={fechaActual}

                                operacion="registrar nuevos gastos"

                            />

                        )}


                    {/* Verificación contable */}

                    {esGastoNuevo &&

                        rutaSeleccionadaValida &&

                        bloqueoGasto.verificando &&

                        !bloqueoGasto.bloqueado && (

                            <p

                                role="status"

                                className="
                text-sm text-muted
            "

                            >

                                Verificando el estado contable
                                de la ruta...

                            </p>

                        )}


                    {/* Descripción */}

                    <div>

                        <label
                            htmlFor="gasto-descripcion"
                            className="
                                block mb-2 text-sm
                                font-medium text-text
                            "
                        >
                            Descripción del gasto
                        </label>

                        <textarea
                            id="gasto-descripcion"
                            rows={3}
                            maxLength={200}
                            disabled={ocupado}
                            value={form.descripcion}
                            onChange={event =>
                                cambiar(
                                    'descripcion',
                                    event.target.value
                                )
                            }
                            placeholder="Describe el motivo del gasto..."
                            className="
                                w-full rounded-control
                                border border-border
                                bg-surface p-3 text-sm
                                outline-none
                                focus:ring-2
                                focus:ring-primary/20
                                resize-none
                                disabled:opacity-50
                            "
                        />

                        <div className="
                            flex justify-between
                            gap-2 mt-1
                        ">

                            <span className="text-xs text-danger">
                                {errors.descripcion}
                            </span>

                            <span className="text-xs text-muted">
                                {form.descripcion.length}/200
                            </span>

                        </div>

                    </div>


                    {/* Monto */}

                    <div className="
                        rounded-card border border-border
                        bg-background p-4 space-y-3
                    ">

                        <Input
                            label="Monto del gasto (COP)"
                            icon={Wallet}
                            inputMode="decimal"
                            placeholder="Ej. 20000"
                            value={form.monto}
                            disabled={ocupado}
                            error={errors.monto}
                            onChange={event =>
                                cambiar('monto', event.target.value)
                            }
                        />

                        <div className="
                            flex items-center justify-between
                            border-t border-border pt-3
                        ">

                            <span className="text-sm text-muted">
                                Total a registrar
                            </span>

                            <span className="
                                text-xl font-bold
                                text-primary tabular-nums
                            ">
                                {montoCentavos !== null
                                    ? formatMonto(form.monto)
                                    : '$0'}
                            </span>

                        </div>

                    </div>

                    {errors.fecha_operacion && (

                        <p className="text-sm text-danger">
                            {errors.fecha_operacion}
                        </p>

                    )}

                    {mensaje && (

                        <p
                            role="alert"
                            className="text-sm text-danger"
                        >
                            {mensaje}
                        </p>

                    )}


                    {/* Acciones */}

                    <div className="
                        flex flex-col-reverse
                        sm:flex-row sm:justify-end
                        gap-3 border-t border-border pt-4
                    ">

                        <Button
                            variant="secondary"
                            disabled={ocupado}
                            onClick={onClose}
                        >
                            Cancelar
                        </Button>

                        <Button

                            type="submit"

                            loading={ocupado}

                            disabled={!puedeRegistrarGasto}

                        >

                            {!ocupado && (

                                <Receipt
                                    size={18}
                                    aria-hidden="true"
                                />

                            )}

                            {ocupado

                                ? 'Procesando gasto...'

                                : bloqueoGasto.verificando

                                    ? 'Verificando jornada...'

                                    : 'Registrar gasto'

                            }

                        </Button>

                    </div>

                </form>

            )}

        </Modal>
    )
}
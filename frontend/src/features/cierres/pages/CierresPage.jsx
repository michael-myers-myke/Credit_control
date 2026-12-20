import {
    useRef,
    useState
} from 'react'

import {
    useQueryClient
} from '@tanstack/react-query'

import {

    RefreshCw,

    Lock,

    RotateCcw,

    Info

} from 'lucide-react'

import {
    toast
} from 'sonner'

import {
    Button,
    Card
} from '../../../components/ui'

import {
    PageHeader
} from '../../../components/common/PageHeader'

import {
    ErrorState
} from '../../../components/common/ErrorState'

import {
    useAuth
} from '../../../hooks/useAuth'


// Componentes reutilizados de Caja

import {
    CajaFilters
} from '../../caja/components/CajaFilters'

import {
    useCaja,
    useRutasCaja
} from '../../caja/hooks/useCaja'

import {
    obtenerFechaColombia
} from '../../caja/utils/cajaConfig'

import {
    esIdCajaValido,
    esFechaCajaValida
} from '../../caja/utils/cajaValidations'


// Hooks de Cierres

import {
    useCierres,
    useCierresJornada
} from '../hooks/useCierres'


// Componentes de Cierres

import {
    CierreEstado
} from '../components/CierreEstado'

import {
    CierreResumen
} from '../components/CierreResumen'

import {
    CierresTable
} from '../components/CierresTable'

import {
    CierreDetalleModal
} from '../components/CierreDetalleModal'


import {
    CerrarDiaModal
} from '../components/CerrarDiaModal'

import {
    ReabrirDiaModal
} from '../components/ReabrirDiaModal'


// Configuración de Cierres

import {

    ESTADOS_CIERRE,

    obtenerEstadoJornada,

    obtenerCierreVigente

} from '../utils/cierreConfig'


import {

    puedeCerrarJornada,
    evaluarReapertura

} from '../utils/cierrePermissions'

import {

    formatFechaCierre

} from '../utils/cierreFormatters'

import {
    puedeOperarCierres
} from '../utils/permisosCierres'


// ==========================================
// PÁGINA PRINCIPAL
// ==========================================

export const CierresPage = () => {

    const {

        usuario,

        sessionId

    } = useAuth()





    const autorizado = Boolean(

        esIdCajaValido(usuario?.id) &&

        sessionId &&

        puedeOperarCierres(
            usuario?.rol,
            'consultar'
        )

    )


    if (!autorizado) {

        return (

            <ErrorState

                title="Acceso no autorizado"

                description="No tienes permisos para consultar los cierres."

            />

        )

    }


    return (

        <CierresContent

            key={`${usuario.id}:${usuario.rol}:${sessionId}`}

            usuario={usuario}

            sessionId={sessionId}

        />

    )

}


// ==========================================
// CONTENIDO DEL MÓDULO
// ==========================================

const CierresContent = ({

    usuario,

    sessionId

}) => {


    const queryClient = useQueryClient()


    // ==========================================
    // ESTADOS
    // ==========================================

    const [

        rutaSeleccionada,

        setRutaSeleccionada

    ] = useState(null)


    const [

        fecha,

        setFecha

    ] = useState(obtenerFechaColombia)


    const [

        cierreDetalleId,

        setCierreDetalleId

    ] = useState(null)


    const [

        actualizacionManual,

        setActualizacionManual

    ] = useState(false)


    // Modal de operaciones

    const [modal, setModal] =
        useState(null)


    // Verificación previa de operaciones

    const [

        verificandoOperacion,

        setVerificandoOperacion

    ] = useState(false)


    // Protección contra aperturas repetidas

    const verificandoRef = useRef(false)


    // ==========================================
    // INFORMACIÓN DE SESIÓN
    // ==========================================

    const opcionesSesion = {

        usuarioId: usuario.id,

        sessionId

    }


    // ==========================================
    // CONSULTA DE RUTAS
    // ==========================================

    const consultaRutas = useRutasCaja({

        ...opcionesSesion

    })


    const rutas = consultaRutas.isSuccess

        ? consultaRutas.data

        : []


    // Seleccionar automáticamente
    // la primera ruta disponible

    const rutaActual = rutaSeleccionada === null

        ? rutas[0]

        : rutas.find(

            ruta =>
                Number(ruta.id) === rutaSeleccionada

        )


    const rutaId = rutaActual

        ? Number(rutaActual.id)

        : null


    // ==========================================
    // VALIDACIÓN DE FILTROS
    // ==========================================

    const hoy = obtenerFechaColombia()


    const rutaValida = Boolean(

        consultaRutas.isSuccess &&

        esIdCajaValido(rutaId)

    )


    const fechaValida = Boolean(

        esFechaCajaValida(fecha) &&

        fecha <= hoy

    )


    const filtrosValidos = Boolean(

        rutaValida &&

        fechaValida

    )


    // ==========================================
    // CONSULTA DEL HISTORIAL
    // ==========================================

    const historial = useCierres({

        ...opcionesSesion,

        rutaId,

        enabled: rutaValida

    })


    const cierres = historial.isSuccess

        ? historial.data

        : []


    // ==========================================
    // CONSULTA DE LA JORNADA
    // ==========================================

    const consultaJornada = useCierresJornada({

        ...opcionesSesion,

        rutaId,

        fecha,

        enabled: filtrosValidos

    })


    const jornadaDisponible = Boolean(

        filtrosValidos &&

        consultaJornada.isSuccess

    )


    const cierresJornada = jornadaDisponible

        ? consultaJornada.data

        : []


    // ==========================================
    // ESTADO CONTABLE DE LA JORNADA
    // ==========================================

    const estadoJornada = jornadaDisponible

        ? obtenerEstadoJornada(cierresJornada)

        : null


    const cierreVigente = jornadaDisponible

        ? obtenerCierreVigente(cierresJornada)

        : null


    const jornadaCerrada =

        estadoJornada === ESTADOS_CIERRE.CERRADO


    const requiereConsultaCaja = Boolean(

        jornadaDisponible &&

        (

            estadoJornada === ESTADOS_CIERRE.ABIERTO ||

            estadoJornada === ESTADOS_CIERRE.REABIERTO

        )

    )


    // ==========================================
    // CONSULTA FINANCIERA DE CAJA
    // ==========================================

    const consultaCaja = useCaja({

        ...opcionesSesion,

        rutaId,

        fecha,

        enabled: requiereConsultaCaja

    })


    const caja =

        requiereConsultaCaja &&
            consultaCaja.isSuccess

            ? consultaCaja.data

            : null


    // ==========================================
    // DETALLE DEL CIERRE SELECCIONADO
    // ==========================================

    const cierreDetalle =

        historial.isSuccess &&
            cierreDetalleId !== null

            ? cierres.find(

                cierre =>
                    Number(cierre.id) === cierreDetalleId

            )

            : null


    // ==========================================
    // ESTADOS DE CARGA
    // ==========================================

    const actualizando =

        actualizacionManual ||

        consultaRutas.isFetching ||

        historial.isFetching ||

        consultaJornada.isFetching ||

        (

            requiereConsultaCaja &&

            consultaCaja.isFetching

        )


    const cargandoResumen = Boolean(

        consultaJornada.isPending ||

        (

            requiereConsultaCaja &&

            consultaCaja.isPending

        )

    )


    // ==========================================
    // PERMISOS Y DISPONIBILIDAD DE OPERACIONES
    // ==========================================

    const esAdmin = puedeOperarCierres(
        usuario.rol,
        'reabrir'
    )


    // Determinar si corresponde mostrar
    // la acción de cierre

    const mostrarCerrarDia = Boolean(

        puedeOperarCierres(
            usuario.rol,
            'cerrar'
        ) &&

        jornadaDisponible &&

        puedeCerrarJornada({

            rol: usuario.rol,

            estado: estadoJornada,

            fecha,

            rutaId

        })

    )


    // Determinar si corresponde mostrar
    // la acción de reapertura

    const mostrarReabrirDia = Boolean(

        esAdmin &&

        jornadaDisponible &&

        jornadaCerrada &&

        cierreVigente

    )


    // Verificar disponibilidad de reapertura

    const evaluacionReapertura = mostrarReabrirDia

        ? evaluarReapertura({

            rol: usuario.rol,

            cierre: cierreVigente,

            cierres: historial.isSuccess

                ? historial.data

                : null

        })

        : null


    // Bloqueo general de acciones

    const operacionesBloqueadas = Boolean(

        actualizando ||

        verificandoOperacion ||

        modal ||

        cierreDetalle

    )


    // Permitir cierre

    const puedeEjecutarCierre = Boolean(

        mostrarCerrarDia &&

        filtrosValidos &&

        consultaCaja.isSuccess &&

        caja &&

        !operacionesBloqueadas

    )


    // Permitir reapertura

    const puedeEjecutarReapertura = Boolean(

        mostrarReabrirDia &&

        filtrosValidos &&

        historial.isSuccess &&

        evaluacionReapertura?.permitido &&

        !operacionesBloqueadas

    )


    // ==========================================
    // CONTROL DE FILTROS
    // ==========================================

    const cambiarRuta = nuevaRuta => {

        setCierreDetalleId(null)

        setRutaSeleccionada(nuevaRuta)

    }


    const cambiarFecha = nuevaFecha => {

        setCierreDetalleId(null)

        setFecha(nuevaFecha)

    }


    // ==========================================
    // CONTROL DEL MODAL DE DETALLE
    // ==========================================

    const abrirDetalle = cierre => {

        if (

            !esIdCajaValido(cierre?.id) ||

            verificandoRef.current ||

            verificandoOperacion ||

            modal

        ) {

            return

        }

        setCierreDetalleId(
            Number(cierre.id)
        )

    }


    const cerrarDetalle = () => {

        setCierreDetalleId(null)

    }


    // ==========================================
    // ACTUALIZACIÓN MANUAL
    // ==========================================

    const actualizarCierres = async () => {

        if (actualizando) return

        setActualizacionManual(true)

        try {

            await Promise.all([

                queryClient.invalidateQueries({

                    queryKey: ['cierres']

                }),

                queryClient.invalidateQueries({

                    queryKey: ['caja']

                })

            ])

        } finally {

            setActualizacionManual(false)

        }

    }


    // ==========================================
    // CONTROL DEL MODAL DE OPERACIONES
    // ==========================================

    const cerrarModal = () => {

        setModal(null)

    }


    // ==========================================
    // ABRIR MODAL DE CIERRE
    // ==========================================

    const abrirCierre = async () => {


        if (

            !puedeEjecutarCierre ||

            verificandoRef.current

        ) {

            return

        }


        if (!navigator.onLine) {

            toast.error(

                'Verifica tu conexión antes de cerrar la jornada.'

            )

            return

        }


        verificandoRef.current = true

        setVerificandoOperacion(true)


        try {


            // Actualizar la información de jornada y caja

            const [

                resultadoJornada,

                resultadoCaja

            ] = await Promise.all([

                consultaJornada.refetch({

                    throwOnError: true

                }),

                consultaCaja.refetch({

                    throwOnError: true

                })

            ])


            // Verificar que las consultas finalizaron

            if (

                !resultadoJornada.isSuccess ||

                !resultadoCaja.isSuccess ||

                resultadoJornada.fetchStatus !== 'idle' ||

                resultadoCaja.fetchStatus !== 'idle'

            ) {

                throw new Error(

                    'No fue posible verificar la jornada.'

                )

            }


            // Verificar estado actualizado

            const estadoActualizado =
                obtenerEstadoJornada(

                    resultadoJornada.data

                )


            const permitido = puedeCerrarJornada({

                rol: usuario.rol,

                estado: estadoActualizado,

                fecha,

                rutaId

            })


            if (!permitido) {

                toast.warning(

                    'El estado de la jornada ha cambiado. Revisa la información actualizada.'

                )

                await historial.refetch()

                return

            }


            // Obtener resumen financiero actualizado

            const cajaActualizada = resultadoCaja.data


            if (

                !cajaActualizada ||

                Number(cajaActualizada.ruta?.id) !== rutaId ||

                cajaActualizada.fecha !== fecha

            ) {

                throw new Error(

                    'La información financiera no corresponde a la jornada seleccionada.'

                )

            }


            // Abrir modal

            setModal({

                tipo: 'cerrar',

                ruta: cajaActualizada.ruta,

                fecha,

                caja: cajaActualizada

            })


        } catch {

            toast.error(

                'No fue posible verificar la información actualizada de la jornada.'

            )

        } finally {

            verificandoRef.current = false

            setVerificandoOperacion(false)

        }

    }


    // ==========================================
    // ABRIR MODAL DE REAPERTURA
    // ==========================================

    const abrirReapertura = async () => {


        if (

            !puedeEjecutarReapertura ||

            !esAdmin ||

            verificandoRef.current

        ) {

            return

        }


        if (!navigator.onLine) {

            toast.error(

                'Verifica tu conexión antes de reabrir la jornada.'

            )

            return

        }


        verificandoRef.current = true

        setVerificandoOperacion(true)


        try {


            // Actualizar jornada e historial

            const [

                resultadoJornada,

                resultadoHistorial

            ] = await Promise.all([

                consultaJornada.refetch({

                    throwOnError: true

                }),

                historial.refetch({

                    throwOnError: true

                })

            ])


            if (

                !resultadoJornada.isSuccess ||

                !resultadoHistorial.isSuccess ||

                resultadoJornada.fetchStatus !== 'idle' ||

                resultadoHistorial.fetchStatus !== 'idle'

            ) {

                throw new Error(

                    'No fue posible verificar el cierre.'

                )

            }


            // Verificar cierre vigente

            const cierreActualizado =
                obtenerCierreVigente(

                    resultadoJornada.data

                )


            if (

                !cierreActualizado ||

                Number(cierreActualizado.id) !==
                Number(cierreVigente.id)

            ) {

                toast.warning(

                    'El cierre seleccionado ha cambiado o ya no está vigente.'

                )

                return

            }


            // Evaluar nuevamente las reglas de reapertura

            const evaluacion = evaluarReapertura({

                rol: usuario.rol,

                cierre: cierreActualizado,

                cierres: resultadoHistorial.data

            })


            if (!evaluacion.permitido) {

                toast.warning(

                    evaluacion.mensaje ||

                    'La jornada no puede reabrirse.'

                )

                return

            }


            // Abrir modal

            setModal({

                tipo: 'reabrir',

                cierre: cierreActualizado

            })


        } catch {

            toast.error(

                'No fue posible verificar la disponibilidad de reapertura.'

            )

        } finally {

            verificandoRef.current = false

            setVerificandoOperacion(false)

        }

    }

    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <div className="space-y-5">


            {/* Encabezado */}

            {/* Encabezado */}

            <PageHeader

                title="Gestión de cierres"

                description="Consulta y administra los cierres diarios de tus rutas."

                actions={

                    <div className="
                        flex flex-wrap gap-2
                    ">


                        {/* Actualizar */}

                        <Button

                            variant="secondary"

                            onClick={actualizarCierres}

                            loading={
                                actualizando &&
                                !verificandoOperacion
                            }

                            disabled={

                                verificandoOperacion ||

                                Boolean(modal) ||

                                Boolean(cierreDetalle)

                            }

                        >

                            {(!actualizando ||
                                verificandoOperacion) && (

                                    <RefreshCw
                                        size={18}
                                        aria-hidden="true"
                                    />

                                )}

                            Actualizar

                        </Button>


                        {/* Cerrar jornada */}

                        {mostrarCerrarDia && (

                            <Button

                                onClick={abrirCierre}

                                disabled={!puedeEjecutarCierre}

                                loading={verificandoOperacion}

                            >

                                {!verificandoOperacion && (

                                    <Lock
                                        size={18}
                                        aria-hidden="true"
                                    />

                                )}

                                {verificandoOperacion

                                    ? 'Verificando...'

                                    : 'Cerrar día'

                                }

                            </Button>

                        )}


                        {/* Reabrir jornada */}

                        {mostrarReabrirDia && (

                            <Button

                                variant="danger"

                                onClick={abrirReapertura}

                                disabled={!puedeEjecutarReapertura}

                                loading={verificandoOperacion}

                            >

                                {!verificandoOperacion && (

                                    <RotateCcw
                                        size={18}
                                        aria-hidden="true"
                                    />

                                )}

                                {verificandoOperacion

                                    ? 'Verificando...'

                                    : 'Reabrir día'

                                }

                            </Button>

                        )}

                    </div>

                }

            />


            {/* Error al consultar rutas */}

            {consultaRutas.isError && (

                <ErrorState

                    title="Error al consultar las rutas"

                    description="No fue posible obtener las rutas disponibles."

                    onRetry={() =>
                        consultaRutas.refetch()
                    }

                    isRetrying={
                        consultaRutas.isFetching
                    }

                />

            )}


            {/* Filtros */}

            {!consultaRutas.isError && (

                <CajaFilters

                    rutas={rutas}

                    rutaId={rutaId}

                    fecha={fecha}

                    onRutaChange={cambiarRuta}

                    onFechaChange={cambiarFecha}

                    loading={

                        consultaRutas.isPending ||

                        actualizacionManual ||

                        verificandoOperacion ||

                        Boolean(modal)

                    }

                />

            )}


            {/* Sin rutas disponibles */}

            {consultaRutas.isSuccess &&
                rutas.length === 0 && (

                    <Card>

                        <div className="
                            text-center py-10
                        ">

                            <h3 className="
                                text-base
                                font-semibold text-text
                            ">

                                Sin rutas disponibles

                            </h3>


                            <p className="
                                mt-2 text-sm text-muted
                            ">

                                No tienes rutas disponibles
                                para consultar los cierres.

                            </p>

                        </div>

                    </Card>

                )}


            {/* Ruta no disponible */}

            {consultaRutas.isSuccess &&
                rutas.length > 0 &&
                !rutaActual && (

                    <Card>

                        <p
                            role="alert"
                            className="text-sm text-warning"
                        >

                            La ruta seleccionada ya no
                            está disponible. Selecciona
                            otra ruta.

                        </p>

                    </Card>

                )}


            {/* Fecha inválida */}

            {rutaValida && !fechaValida && (

                <Card>

                    <p
                        role="alert"
                        className="text-sm text-warning"
                    >

                        Selecciona una fecha válida.
                        No se permiten fechas futuras.

                    </p>

                </Card>

            )}


            {/* Estado y resumen de jornada */}

            {filtrosValidos && (

                <>

                    {/* Error al consultar la jornada */}

                    {consultaJornada.isError ? (

                        <ErrorState

                            title="Error al consultar la jornada"

                            description={

                                consultaJornada.error
                                    ?.response
                                    ?.data
                                    ?.message ||

                                'No fue posible determinar el estado de la jornada.'

                            }

                            onRetry={() =>
                                consultaJornada.refetch()
                            }

                            isRetrying={
                                consultaJornada.isFetching
                            }

                        />

                    ) : (

                        <>

                            {/* Estado contable */}

                            <CierreEstado

                                cierres={cierresJornada}

                                loading={
                                    consultaJornada.isPending
                                }

                                disponible={
                                    jornadaDisponible
                                }

                            />


                            {/* Restricción de reapertura */}

                            {mostrarReabrirDia &&

                                historial.isSuccess &&

                                !historial.isFetching &&

                                evaluacionReapertura?.motivo ===
                                'CIERRE_POSTERIOR' && (

                                    <div

                                        role="status"

                                        className="
                                        flex items-start gap-3
                                        rounded-card
                                        border border-warning/20
                                        bg-warning/10
                                        px-4 py-3
                                        "

                                    >

                                        <Info

                                            size={20}

                                            className="
                                            shrink-0
                                            mt-0.5 text-warning
                                            "

                                            aria-hidden="true"

                                        />


                                        <div className="space-y-1">

                                            <p className="
                    text-sm font-semibold
                    text-warning
                ">

                                                Reapertura no disponible

                                            </p>


                                            <p className="
                    text-sm text-text
                    leading-relaxed
                ">

                                                Esta ruta tiene un cierre posterior
                                                vigente correspondiente al{' '}

                                                <strong>

                                                    {formatFechaCierre(

                                                        evaluacionReapertura
                                                            .cierrePosterior
                                                            .fecha

                                                    )}

                                                </strong>.

                                                Debes reabrir primero esa jornada.

                                            </p>

                                        </div>

                                    </div>

                                )}


                            {/* Resumen financiero */}

                            {requiereConsultaCaja &&
                                consultaCaja.isError ? (

                                <ErrorState

                                    title="Error al consultar la caja"

                                    description={

                                        consultaCaja.error
                                            ?.response
                                            ?.data
                                            ?.message ||

                                        'No fue posible obtener el resumen financiero.'

                                    }

                                    onRetry={() =>
                                        consultaCaja.refetch()
                                    }

                                    isRetrying={
                                        consultaCaja.isFetching
                                    }

                                />

                            ) : (

                                <CierreResumen

                                    estado={estadoJornada}

                                    cierreVigente={
                                        jornadaCerrada
                                            ? cierreVigente
                                            : null
                                    }

                                    caja={caja}

                                    loading={
                                        cargandoResumen
                                    }

                                />

                            )}

                        </>

                    )}

                </>

            )}


            {/* Historial de cierres */}

            {rutaValida && (

                <>

                    {historial.isError ? (

                        <ErrorState

                            title="Error al consultar los cierres"

                            description={

                                historial.error
                                    ?.response
                                    ?.data
                                    ?.message ||

                                'No fue posible obtener el historial de cierres.'

                            }

                            onRetry={() =>
                                historial.refetch()
                            }

                            isRetrying={
                                historial.isFetching
                            }

                        />

                    ) : (

                        <CierresTable

                            key={rutaId}

                            cierres={cierres}

                            loading={historial.isPending}

                            onVerDetalle={abrirDetalle}

                        />

                    )}

                </>

            )}


            {/* Modal de detalle */}

            {cierreDetalle && (

                <CierreDetalleModal

                    cierre={cierreDetalle}

                    onClose={cerrarDetalle}

                />

            )}


            {/* Modal de cierre de jornada */}

            {modal?.tipo === 'cerrar' && (

                <CerrarDiaModal

                    key={`${modal.ruta.id}-${modal.fecha}`}

                    ruta={modal.ruta}

                    fecha={modal.fecha}

                    caja={modal.caja}

                    usuarioId={usuario.id}

                    sessionId={sessionId}

                    onClose={cerrarModal}

                    onActualizar={actualizarCierres}

                />

            )}


            {/* Modal de reapertura */}

            {modal?.tipo === 'reabrir' &&

                esAdmin && (

                    <ReabrirDiaModal

                        key={modal.cierre.id}

                        cierre={modal.cierre}

                        cierres={

                            historial.isSuccess

                                ? historial.data

                                : null

                        }

                        usuarioId={usuario.id}

                        rol={usuario.rol}

                        sessionId={sessionId}

                        onClose={cerrarModal}

                        onActualizar={actualizarCierres}

                    />

                )}

        </div>

    )

}
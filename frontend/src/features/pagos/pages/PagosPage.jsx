import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'
import {
    useState,
    useEffect,
    useRef
} from 'react'


import { toast } from 'sonner'

import {
    OperacionesRevisionPanel
} from '../components/OperacionesRevisionPanel'

import {
    capturarSesionSolicitud,
    validarSesionSolicitud
} from '../../../api/axiosClient'

import {
    obtenerCuotasPendientes
} from '../api/pagosApi'

import { RefreshCw } from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'


import { PagoFormModal } from
    '../components/PagoFormModal'

import {
    obtenerOperacionPendiente,
    obtenerStorageKey,
    PAGO_STORAGE_EVENT
} from '../utils/pagoOperacionStorage'

import {
    PAGOS_REGISTRO_QA_MODE,
    esIdValido,
    aCentavos
} from '../utils/pagoOperacionUtils'


import {
    Button
} from '../../../components/ui'

import { PageHeader } from
    '../../../components/common/PageHeader'

import { ErrorState } from
    '../../../components/common/ErrorState'

import { usePagination } from
    '../../../hooks/usePagination'

import { PagosStats } from
    '../components/PagosStats'

import { PagosTabs } from
    '../components/PagosTabs'

import { PagosFilters } from
    '../components/PagosFilters'

import { CuotasPendientesTable } from
    '../components/CuotasPendientesTable'

import { HistorialPagosTable } from
    '../components/HistorialPagosTable'

import {
    usePagos,
    useCuotasPendientes,
    useResumenPagos
} from '../hooks/usePagos'

import { usePagosFilters } from
    '../hooks/usePagosFilters'


const EMPTY_REGISTROS = []


export const PagosPage = () => {

    const {
        usuario,
        sessionId
    } = useAuth()

    return (

        <PagosPageContent

            key={`${usuario?.id}:${usuario?.rol}:${sessionId}`}

            usuario={usuario}

        />

    )

}


const PagosPageContent = ({ usuario }) => {

    const canManage =
        usuario?.rol === 'admin' ||
        usuario?.rol === 'cobrador'


    const [activeTab, setActiveTab] =
        useState('pendientes')


    const [cuotaSeleccionada, setCuotaSeleccionada] =
        useState(null)

    const [operacionRecuperada, setOperacionRecuperada] =
        useState(null)

    const consultandoCuotaRef = useRef(false)

    const [consultandoCuota, setConsultandoCuota] =
        useState(false)

    const [estadoOperacion, setEstadoOperacion] =
        useState(() => {

            try {

                return {

                    pendiente:
                        esIdValido(usuario?.id)
                            ? obtenerOperacionPendiente(usuario.id)
                            : null,

                    error: null

                }

            } catch (error) {

                return {
                    pendiente: null,
                    error: error.message
                }

            }

        })


    useEffect(() => {

        if (
            !RECUPERACION_DISPONIBLE ||
            !esIdValido(usuario?.id)
        ) return

        const sincronizar = () => {

            try {

                setEstadoOperacion({

                    pendiente:
                        obtenerOperacionPendiente(usuario.id),

                    error: null

                })

            } catch (error) {

                setEstadoOperacion({

                    pendiente: null,

                    error: error.message

                })

            }

        }

        const handleStorage = event => {

            if (
                event.key === null ||
                event.key === obtenerStorageKey(usuario.id)
            ) {

                sincronizar()

            }

        }

        const handleOperacion = event => {

            if (
                event.detail?.storageKey ===
                obtenerStorageKey(usuario.id)
            ) {

                sincronizar()

            }

        }

        window.addEventListener(
            'storage',
            handleStorage
        )

        window.addEventListener(
            PAGO_STORAGE_EVENT,
            handleOperacion
        )

        window.addEventListener(
            'focus',
            sincronizar
        )

        return () => {

            window.removeEventListener(
                'storage',
                handleStorage
            )

            window.removeEventListener(
                PAGO_STORAGE_EVENT,
                handleOperacion
            )

            window.removeEventListener(
                'focus',
                sincronizar
            )

        }

    }, [usuario?.id])


    const actualizarOperacionPendiente = () => {

        try {

            const pendiente =
                obtenerOperacionPendiente(usuario.id)

            setEstadoOperacion({
                pendiente,
                error: null
            })

            return {
                pendiente,
                error: null
            }

        } catch (error) {

            const resultado = {
                pendiente: null,
                error: error.message
            }

            setEstadoOperacion(resultado)

            return resultado

        }

    }


    const handleRegistrarPago = async cuota => {

        if (
            !canManage ||
            !PAGOS_REGISTRO_QA_MODE ||
            !esIdValido(cuota?.cuota_id) ||
            cuota?.ruta_activa !== true ||
            cuotaSeleccionada ||
            operacionRecuperada ||
            consultandoCuotaRef.current
        ) return


        consultandoCuotaRef.current = true

        setConsultandoCuota(true)


        try {

            const sesionOriginal =
                capturarSesionSolicitud(usuario.id)


            const estadoActual =
                actualizarOperacionPendiente()

            if (estadoActual.error) {

                throw new Error(
                    estadoActual.error
                )

            }

            if (estadoActual.pendiente) {

                throw new Error(
                    'Debes resolver la operación pendiente antes de continuar.'
                )

            }


            // Consulta nueva, sin utilizar el saldo
            // almacenado previamente en la tabla.
            const cuotasActualizadas =
                await obtenerCuotasPendientes()


            validarSesionSolicitud(sesionOriginal)


            if (!Array.isArray(cuotasActualizadas)) {

                throw new Error(
                    'La respuesta de cuotas no es válida.'
                )

            }


            const cuotaActualizada =
                cuotasActualizadas.find(
                    item =>
                        item.cuota_id === cuota.cuota_id
                )


            if (
                !cuotaActualizada ||
                cuotaActualizada.ruta_activa !== true
            ) {

                throw new Error(
                    'La cuota ya no está disponible para recibir pagos.'
                )

            }


            const saldoActual =
                aCentavos(
                    cuotaActualizada.saldo_pendiente
                )


            if (
                saldoActual === null ||
                saldoActual <= 0n
            ) {

                throw new Error(
                    'La cuota no tiene un saldo pendiente válido.'
                )

            }


            // Comprobar nuevamente el almacenamiento
            // después de la consulta asíncrona.
            const estadoPosterior =
                actualizarOperacionPendiente()

            if (estadoPosterior.error) {

                throw new Error(
                    estadoPosterior.error
                )

            }

            if (estadoPosterior.pendiente) {

                throw new Error(
                    'Existe una operación pendiente que debes resolver.'
                )

            }


            validarSesionSolicitud(sesionOriginal)


            setCuotaSeleccionada(
                cuotaActualizada
            )

        } catch (error) {

            toast.error(

                error.response?.data?.message ??

                error.message ??

                'No fue posible actualizar la cuota.'

            )

        } finally {

            consultandoCuotaRef.current = false

            setConsultandoCuota(false)

        }

    }


    const handleRecuperarPago = () => {

        if (
            consultandoCuotaRef.current ||
            !canManage ||
            !RECUPERACION_DISPONIBLE ||
            cuotaSeleccionada ||
            operacionRecuperada
        ) return

        const estado =
            actualizarOperacionPendiente()

        if (
            !estado.pendiente ||
            estado.error
        ) return

        setOperacionRecuperada(
            estado.pendiente
        )

    }


    const handleCerrarPago = () => {

        setCuotaSeleccionada(null)

        setOperacionRecuperada(null)

        actualizarOperacionPendiente()

    }


    // Consultas independientes
    const resumenQuery = useResumenPagos({

        enabled: canManage

    })


    const pendientesQuery = useCuotasPendientes({

        enabled:
            canManage &&
            activeTab === 'pendientes'

    })


    const historialQuery = usePagos({

        enabled:
            canManage &&
            activeTab === 'historial'

    })


    const activeQuery =
        activeTab === 'pendientes'
            ? pendientesQuery
            : historialQuery


    const registros =
        activeQuery.data ?? EMPTY_REGISTROS


    // Filtros
    const filters = usePagosFilters(
        registros,
        activeTab
    )


    // Paginación
    const cuotasHoy = activeTab === 'pendientes'
        ? filters.filteredRegistros.filter(cuota => cuota.vence_hoy).length
        : 0

    const {

        currentPage,
        totalPages,
        totalItems,
        paginatedData,
        goToPage,
        resetPage

    } = usePagination(
        filters.filteredRegistros,
        Math.max(10, cuotasHoy)
    )


    const handleChangeTab = tab => {

        if (tab === activeTab) return

        filters.clearFilters()
        resetPage()
        setActiveTab(tab)

    }


    const handleRefresh = async () => {

        await Promise.allSettled([

            resumenQuery.refetch(),

            activeQuery.refetch()

        ])

    }


    if (!canManage) {

        return (

            <ErrorState
                title="Acceso no disponible"
                description="
                    No tienes permisos para consultar pagos.
                "
            />

        )

    }


    return (

        <div className="space-y-5">

            <PageHeader

                title="Pagos"

                description={
                    usuario.rol === 'admin'
                        ? 'Consulta las cuotas y el historial de pagos.'
                        : 'Consulta los pagos y cuotas de tus rutas.'
                }

                actions={

                    <Button
                        variant="secondary"
                        onClick={handleRefresh}
                        disabled={
                            resumenQuery.isFetching ||
                            activeQuery.isFetching
                        }
                    >

                        <RefreshCw size={17} />

                        Actualizar

                    </Button>

                }

            />


            {RECUPERACION_DISPONIBLE && (
                estadoOperacion.pendiente ||
                estadoOperacion.error
            ) && (

                    <div className="
        flex flex-wrap items-center
        justify-between gap-3
        rounded-card border border-warning/30
        bg-warning/5 p-4
    ">

                        <div className="space-y-1">

                            <p className="font-semibold text-warning">
                                Operación de pago pendiente
                            </p>

                            <p className="text-sm text-muted">

                                {estadoOperacion.error ||
                                    `Existe una operación sin resolver para la cuota #${estadoOperacion.pendiente?.datos.cuota_id}.`
                                }

                            </p>

                        </div>

                        <Button
                            variant="secondary"
                            onClick={handleRecuperarPago}
                            disabled={
                                consultandoCuota ||
                                Boolean(estadoOperacion.error) ||
                                Boolean(cuotaSeleccionada) ||
                                Boolean(operacionRecuperada)
                            }
                        >
                            Recuperar operación
                        </Button>

                    </div>

                )}



            {resumenQuery.isError ? (

                <ErrorState
                    title="Error al cargar indicadores"
                    description="
                        No fue posible consultar el resumen.
                    "
                    onRetry={() => resumenQuery.refetch()}
                    isRetrying={resumenQuery.isFetching}
                />

            ) : (

                <PagosStats
                    resumen={resumenQuery.data}
                    isLoading={resumenQuery.isPending}
                />

            )}


            {usuario?.rol === 'admin' && (

                <OperacionesRevisionPanel
                    usuario={usuario}
                />

            )}

            <section className="
                rounded-card
                border border-border
                bg-surface shadow-card
                overflow-hidden
            ">

                <PagosTabs
                    activeTab={activeTab}
                    onChange={handleChangeTab}
                />


                <PagosFilters
                    activeTab={activeTab}
                    filters={filters}
                    onResetPage={resetPage}
                />


                {activeQuery.isError ? (

                    <div className="p-4">

                        <ErrorState
                            title="Error al cargar registros"
                            description="
                                No fue posible consultar
                                la información solicitada.
                            "
                            onRetry={() => activeQuery.refetch()}
                            isRetrying={activeQuery.isFetching}
                        />

                    </div>

                ) : activeTab === 'pendientes' ? (

                    <CuotasPendientesTable
                        cuotas={paginatedData}
                        isLoading={activeQuery.isPending}
                        hasFilters={filters.hasFilters}
                        onRegistrarPago={handleRegistrarPago}
                        registroDeshabilitado={
                            consultandoCuota ||
                            !PAGOS_REGISTRO_QA_MODE ||
                            Boolean(estadoOperacion.pendiente) ||
                            Boolean(estadoOperacion.error) ||
                            Boolean(cuotaSeleccionada) ||
                            Boolean(operacionRecuperada)
                        }
                    />

                ) : (

                    <HistorialPagosTable
                        pagos={paginatedData}
                        isLoading={activeQuery.isPending}
                        hasFilters={filters.hasFilters}
                    />

                )}


                {!activeQuery.isPending &&
                    !activeQuery.isError && (

                        <div className="
                        flex flex-wrap items-center
                        justify-between gap-3
                        border-t border-border p-4
                    ">

                            <p className="text-xs text-muted">

                                {totalItems === 1 ? '1 registro encontrado' : `${totalItems} registros encontrados`}

                            </p>

                            <div className="
                            flex items-center gap-3
                        ">

                                <Button
                                    variant="secondary"
                                    disabled={currentPage <= 1}
                                    onClick={() => goToPage(
                                        currentPage - 1
                                    )}
                                >
                                    Anterior
                                </Button>

                                <span className="text-xs text-muted">

                                    Página {currentPage} de{' '}
                                    {Math.max(totalPages, 1)}

                                </span>

                                <Button
                                    variant="secondary"
                                    disabled={
                                        currentPage >= totalPages
                                    }
                                    onClick={() => goToPage(
                                        currentPage + 1
                                    )}
                                >
                                    Siguiente
                                </Button>

                            </div>

                        </div>

                    )}

                {(cuotaSeleccionada || operacionRecuperada) && (

                    <PagoFormModal

                        key={
                            operacionRecuperada?.idempotencyKey ??
                            `cuota-${cuotaSeleccionada?.cuota_id}`
                        }

                        cuota={cuotaSeleccionada}

                        usuarioId={usuario.id}

                        operacionRecuperada={operacionRecuperada}

                        onClose={handleCerrarPago}

                    />

                )}

            </section>

        </div>

    )

}
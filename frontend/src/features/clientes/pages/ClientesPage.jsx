import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'

import { toast } from 'sonner'
import { useCambiarEstadoCliente } from '../hooks/useClientesMutations'
import { useState, useEffect, useMemo } from 'react'

import { Plus } from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'

import {
    Button,
    Pagination
} from '../../../components/ui'

import { PageHeader } from
    '../../../components/common/PageHeader'

import { ErrorState } from
    '../../../components/common/ErrorState'

import { usePagination } from
    '../../../hooks/usePagination'

import { ClientesStats } from
    '../components/ClientesStats'

import { ClientesFilters } from
    '../components/ClientesFilters'

import { ClientesTable } from
    '../components/ClientesTable'

import { ClienteFormModal } from
    '../components/ClienteFormModal'

import { ClienteDetalleModal } from
    '../components/ClienteDetalleModal'

import { useClientes } from
    '../hooks/useClientes'

import { useClientesFilters } from
    '../hooks/useClientesFilters'

import { CreditoFormModal } from
    '../../creditos/components/CreditoFormModal'

import {
    obtenerOperacionPendiente,
    obtenerStorageKey
} from '../../creditos/utils/creditoOperacionStorage'

import {
    CREDITOS_REGISTRO_QA_MODE,
    CREDITOS_PREVIEW_QA_MODE
} from '../../creditos/utils/creditoConfig'



export const ClientesPage = () => {

    const { usuario } = useAuth()

    return (
        <ClientesPageContent
            key={usuario?.id ?? 'sin-sesion'}
            usuario={usuario}
        />
    )

}

const ClientesPageContent = ({ usuario }) => {


    const canManage =
        usuario?.rol === 'admin' ||
        usuario?.rol === 'cobrador'


    // 2. Obtener clientes desde el backend
    const {

        data: registros = [],
        isPending,
        isError,
        error,
        refetch,
        isFetching

    } = useClientes()


    const esAdmin = usuario?.rol === 'admin'
    const [verInactivos, setVerInactivos] = useState(false)
    const cambio = useCambiarEstadoCliente()
    const clientes = useMemo(() => registros.filter(cliente =>
        (cliente.activo === false) === (esAdmin && verInactivos)
    ), [registros, esAdmin, verInactivos])

    const cambiarEstado = ({ id, nombre, documento, activo }) => {
        if (!esAdmin || cambio.isPending) return
        const accion = activo ? 'Deshabilitar' : 'Reactivar'
        if (!window.confirm(
            `¿${accion} a ${nombre} (documento ${documento}, ID ${id})?\nSe conservará su historial.`
        )) return

        cambio.mutate({ id, documento, activo: !activo }, {
            onSuccess: () => toast.success(activo ? 'Cliente deshabilitado' : 'Cliente reactivado'),
            onError: error => toast.error(error.response?.data?.message ||
                'No se pudo cambiar el estado del cliente.')
        })
    }

    // 3. Administrar filtros
    const {

        search,
        setSearch,

        route,
        setRoute,

        status,
        setStatus,

        routeOptions,
        filteredClientes,

        clearFilters

    } = useClientesFilters(clientes)


    // 4. Administrar paginación
    const {

        currentPage,
        totalPages,
        totalItems,
        pageSize,
        paginatedData,
        goToPage,
        resetPage

    } = usePagination(filteredClientes, 10)


    // 5. Modal de creación y edición
    const [isModalOpen, setIsModalOpen] =
        useState(false)

    const [clienteSeleccionado, setClienteSeleccionado] =
        useState(null)


    // 6. Modal de detalle
    const [clienteDetalleId, setClienteDetalleId] =
        useState(null)


    // Modal de crédito

    const [clienteCredito, setClienteCredito] =
        useState(null)


    const [operacionRecuperada, setOperacionRecuperada] =
        useState(null)

    const [errorRecuperacion, setErrorRecuperacion] =
        useState(null)

    const [estadoOperacion, setEstadoOperacion] =
        useState(() => {

            if (
                !RECUPERACION_DISPONIBLE ||
                !Number.isInteger(usuario?.id)
            ) {

                return {
                    pendiente: null,
                    error: null
                }

            }

            try {

                return {

                    pendiente:
                        obtenerOperacionPendiente(usuario.id),

                    error: null

                }

            } catch (error) {

                return {

                    pendiente: null,

                    error: error.message

                }

            }

        })

    // Sincronizar operaciones pendientes entre pestañas
    useEffect(() => {

        if (
            !RECUPERACION_DISPONIBLE ||
            !Number.isInteger(usuario?.id)
        ) return


        const storageKey =
            obtenerStorageKey(usuario.id)


        const sincronizarOperacion = () => {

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


        // Cambios realizados desde otra pestaña
        const handleStorage = event => {

            if (
                event.storageArea === localStorage &&
                (
                    event.key === storageKey ||
                    event.key === null
                )
            ) {

                sincronizarOperacion()

            }

        }


        // Cambios realizados desde esta pestaña
        const handleOperacionLocal = event => {

            if (
                event.detail?.storageKey === storageKey
            ) {

                sincronizarOperacion()

            }

        }


        window.addEventListener(
            'storage',
            handleStorage
        )

        window.addEventListener(
            'creditos:operacion-pendiente',
            handleOperacionLocal
        )

        window.addEventListener(
            'focus',
            sincronizarOperacion
        )


        return () => {

            window.removeEventListener(
                'storage',
                handleStorage
            )

            window.removeEventListener(
                'creditos:operacion-pendiente',
                handleOperacionLocal
            )

            window.removeEventListener(
                'focus',
                sincronizarOperacion
            )

        }

    }, [usuario?.id])

    // Verificar filtros activos
    const hasFilters =

        search.trim() !== '' ||
        route !== 'all' ||
        status !== 'all'


    // 7. Funciones para modificar filtros
    const handleSearchChange = value => {

        setSearch(value)

        resetPage()

    }


    const handleRouteChange = value => {

        setRoute(value)

        resetPage()

    }


    const handleStatusChange = value => {

        setStatus(value)

        resetPage()

    }


    const handleClearFilters = () => {

        clearFilters()

        resetPage()

    }


    // 8. Abrir modal para crear cliente
    const handleCrearCliente = () => {

        if (!canManage) return

        setClienteDetalleId(null)

        setClienteSeleccionado(null)

        setIsModalOpen(true)

    }


    // 9. Abrir modal para editar cliente
    const handleEditarCliente = cliente => {

        if (!canManage) return

        if (!cliente || cliente.activo === false || cliente.ruta_activa !== true) {

            return

        }

        setClienteDetalleId(null)

        setClienteSeleccionado(cliente)

        setIsModalOpen(true)

    }


    // 10. Cerrar formulario
    const handleCerrarModal = () => {

        setIsModalOpen(false)

        setClienteSeleccionado(null)

    }


    // 11. Abrir modal de detalle
    const handleVerCliente = cliente => {

        if (!canManage) return

        if (

            !Number.isInteger(cliente?.id) ||

            cliente.id <= 0 ||

            cliente.id > 2147483647

        ) {

            return

        }

        if (isModalOpen) return

        setClienteDetalleId(cliente.id)

    }


    // 12. Cerrar modal de detalle
    const handleCerrarDetalle = () => {

        setClienteDetalleId(null)

    }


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




    // Abrir modal de crédito

    const handleCrearCredito = cliente => {

        if (!canManage) return

        if (
            !Number.isInteger(cliente?.id) ||
            cliente.id <= 0 ||
            cliente.id > 2147483647
        ) return

        if (cliente.activo === false || cliente.ruta_activa !== true) return

        if (
            isModalOpen ||
            clienteDetalleId !== null ||
            clienteCredito !== null
        ) return


        // Comprobar almacenamiento antes de abrir
        // una nueva operación.
        if (RECUPERACION_DISPONIBLE) {

            const estado =
                actualizarOperacionPendiente()

            if (estado.error || estado.pendiente) {

                return

            }

        }

        setErrorRecuperacion(null)

        setOperacionRecuperada(null)

        setClienteCredito(cliente)

    }




    const handleRecuperarCredito = () => {

        if (!canManage) return

        if (
            !CREDITOS_REGISTRO_QA_MODE ||
            !CREDITOS_PREVIEW_QA_MODE
        ) return

        if (
            isModalOpen ||
            clienteDetalleId !== null ||
            clienteCredito !== null
        ) return

        setErrorRecuperacion(null)

        const estado =
            actualizarOperacionPendiente()

        if (estado.error || !estado.pendiente) return

        const pendiente = estado.pendiente


        // Buscar cliente dentro del listado autorizado
        const cliente = registros.find(

            item => item.id === pendiente.datos.cliente_id

        )

        if (!cliente) {

            setErrorRecuperacion(

                'El cliente de la operación pendiente no está disponible en tu listado actual. Verifica tus permisos antes de continuar.'

            )

            return

        }


        // No exigir una ruta activa para recuperar.
        // El backend verificará los permisos y el estado.

        setOperacionRecuperada(pendiente)

        setClienteCredito(cliente)

    }



    // Cerrar modal de crédito

    const handleCerrarCredito = () => {

        setClienteCredito(null)

        setOperacionRecuperada(null)

        setErrorRecuperacion(null)

        if (RECUPERACION_DISPONIBLE) {

            actualizarOperacionPendiente()

        }

    }



    return (

        <div className="space-y-6">

            {/* Encabezado de página */}

            <PageHeader

                title="Clientes"

                description={

                    usuario?.rol === 'admin'

                        ? 'Administra los clientes y sus datos de contacto.'

                        : 'Gestiona los clientes de tus rutas asignadas.'

                }

                actions={

                    canManage && (

                        <Button onClick={handleCrearCliente}>

                            <Plus size={18} />

                            Nuevo cliente

                        </Button>

                    )

                }

            />



            {/* Operación de crédito pendiente */}

            {canManage &&
                RECUPERACION_DISPONIBLE &&
                (
                    estadoOperacion.pendiente ||
                    estadoOperacion.error
                ) && (

                    <section className="
            rounded-card
            border border-warning/20
            bg-warning/5
            p-4 space-y-3
        ">

                        <div>

                            <h3 className="
                    text-sm font-semibold text-warning
                ">

                                {estadoOperacion.error

                                    ? 'Error de almacenamiento'

                                    : 'Operación de crédito pendiente'

                                }

                            </h3>

                            <p className="
                    mt-1 text-sm text-muted
                ">

                                {estadoOperacion.error ||

                                    'Existe una operación anterior sin resolver. Recupérala antes de iniciar un nuevo registro.'

                                }

                            </p>

                        </div>

                        {estadoOperacion.pendiente && (

                            <>

                                <p className="text-xs text-muted">

                                    Cliente #{
                                        estadoOperacion.pendiente
                                            .datos.cliente_id
                                    }

                                </p>

                                <Button

                                    type="button"

                                    variant="secondary"

                                    disabled={
                                        !CREDITOS_REGISTRO_QA_MODE ||
                                        !CREDITOS_PREVIEW_QA_MODE ||
                                        isPending ||
                                        isError ||
                                        isModalOpen ||
                                        clienteDetalleId !== null ||
                                        clienteCredito !== null
                                    }

                                    onClick={handleRecuperarCredito}

                                >

                                    Recuperar operación

                                </Button>

                            </>

                        )}

                        {errorRecuperacion && (

                            <p
                                role="alert"
                                className="text-xs text-danger"
                            >

                                {errorRecuperacion}

                            </p>

                        )}

                    </section>

                )
            }



            {/* Manejo de errores */}

            {isError ? (

                <ErrorState

                    title="Error al cargar los clientes"

                    description={

                        error?.response?.status === 403

                            ? 'No tienes permisos para consultar los clientes.'

                            : 'No fue posible consultar los clientes.'

                    }

                    onRetry={() => refetch()}

                    isRetrying={isFetching}

                />

            ) : (

                <>

                    {/* Estadísticas y filtros */}

                    {!isPending && (

                        <>

                            {esAdmin && (
                                <label className="flex items-center gap-2 text-sm">
                                    <input type="checkbox" checked={verInactivos}
                                        onChange={event => {
                                            setVerInactivos(event.target.checked)
                                            handleClearFilters()
                                        }}
                                    />
                                    Mostrar solo clientes deshabilitados
                                </label>
                            )}

                            <ClientesStats
                                clientes={clientes}
                            />

                            <ClientesFilters

                                search={search}

                                onSearchChange={
                                    handleSearchChange
                                }

                                route={route}

                                onRouteChange={
                                    handleRouteChange
                                }

                                routeOptions={routeOptions}

                                status={status}

                                onStatusChange={
                                    handleStatusChange
                                }

                                onClear={
                                    handleClearFilters
                                }

                            />

                        </>

                    )}


                    {/* Tabla de clientes */}


                    <ClientesTable

                        clientes={paginatedData}

                        isLoading={isPending}

                        hasFilters={hasFilters}

                        canManage={canManage}
                        onChangeStatus={esAdmin ? cambiarEstado : undefined}
                        changingStatus={cambio.isPending}

                        onEdit={
                            canManage
                                ? handleEditarCliente
                                : undefined
                        }

                        onView={
                            canManage
                                ? handleVerCliente
                                : undefined
                        }

                        onCreateCredit={
                            canManage
                                ? handleCrearCredito
                                : undefined
                        }

                    />



                    {/* Paginación */}

                    {!isPending && (

                        <Pagination

                            currentPage={currentPage}

                            totalPages={totalPages}

                            totalItems={totalItems}

                            pageSize={pageSize}

                            onPageChange={goToPage}

                        />

                    )}

                </>

            )}


            {/* Modal de creación y edición */}

            {canManage && isModalOpen && (

                <ClienteFormModal

                    key={
                        clienteSeleccionado?.id ?? 'create'
                    }

                    isOpen={isModalOpen}

                    onClose={handleCerrarModal}

                    cliente={clienteSeleccionado}

                />

            )}


            {/* Modal de detalle */}

            {canManage && clienteDetalleId !== null && (

                <ClienteDetalleModal

                    key={clienteDetalleId}

                    isOpen={true}

                    onClose={handleCerrarDetalle}

                    clienteId={clienteDetalleId}

                />

            )}



            {/* Modal de crédito */}

            {canManage && clienteCredito !== null && (

                <CreditoFormModal

                    key={`${usuario.id}:${clienteCredito.id}`}

                    isOpen={true}

                    cliente={clienteCredito}

                    operacionRecuperada={operacionRecuperada}

                    onClose={handleCerrarCredito}

                />

            )}



        </div>

    )

}


import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, ArrowRight } from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'

import {
    Button,
    Pagination
} from '../../../components/ui'

import {
    PageHeader
} from '../../../components/common/PageHeader'

import {
    ErrorState
} from '../../../components/common/ErrorState'

import {
    usePagination
} from '../../../hooks/usePagination'

import {
    CreditosStats
} from '../components/CreditosStats'

import {
    CreditosFilters
} from '../components/CreditosFilters'

import {
    CreditosTable
} from '../components/CreditosTable'

import {
    CreditoDetalleModal
} from '../components/CreditoDetalleModal'

import {
    useCreditos
} from '../hooks/useCreditos'

import {
    useCreditosFilters
} from '../hooks/useCreditosFilters'

import {
    creditosMock
} from '../mocks/creditosMock.js'

import {
    CREDITOS_DEMO_MODE
} from '../utils/creditoConfig'


const EMPTY_CREDITOS = []


// Aislar los estados de la página por usuario
export const CreditosPage = () => {

    const { usuario } = useAuth()

    return (

        <CreditosPageContent
            key={usuario?.id ?? 'sin-sesion'}
            usuario={usuario}
        />

    )

}


const CreditosPageContent = ({ usuario }) => {

    const navigate = useNavigate()

    const canManage =
        usuario?.rol === 'admin' ||
        usuario?.rol === 'cobrador'


    // Consulta real
    const query = useCreditos({

        enabled:
            canManage && !CREDITOS_DEMO_MODE,

        usuarioId: usuario?.id ?? null

    })


    // Seleccionar fuente de datos
    const creditos = !canManage

        ? EMPTY_CREDITOS

        : CREDITOS_DEMO_MODE

            ? creditosMock

            : query.data ?? EMPTY_CREDITOS


    const isPending =
        !CREDITOS_DEMO_MODE && query.isPending

    const isError =
        !CREDITOS_DEMO_MODE && query.isError


    // Filtros
    const {

        search,
        setSearch,

        route,
        setRoute,

        status,
        setStatus,

        date,
        setDate,

        routeOptions,
        filteredCreditos,
        hasFilters,

        clearFilters

    } = useCreditosFilters(creditos)


    // Paginación
    const {

        currentPage,
        totalPages,
        totalItems,
        pageSize,
        paginatedData,
        goToPage,
        resetPage

    } = usePagination(filteredCreditos, 10)


    // Detalle del crédito
    const [detalleId, setDetalleId] = useState(null)

    const creditoDemo = CREDITOS_DEMO_MODE

        ? creditos.find(
            credito => credito.id === detalleId
        )

        : null


    // Funciones de filtros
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


    const handleDateChange = value => {

        setDate(value)
        resetPage()

    }


    const handleClearFilters = () => {

        clearFilters()
        resetPage()

    }


    // Consultar detalle
    const handleVerCredito = credito => {

        if (!canManage) return

        if (
            !Number.isInteger(credito?.id) ||
            credito.id <= 0 ||
            credito.id > 2147483647
        ) {

            return

        }

        setDetalleId(credito.id)

    }


    const handleIrAClientes = () => {

        navigate('/clientes')

    }


    const handleCerrarDetalle = () => {

        setDetalleId(null)

    }


    // Validar permisos
    if (!canManage) {

        return (

            <ErrorState
                title="Acceso no disponible"
                description="No tienes permisos para consultar créditos."
            />

        )

    }


    return (

        <div className="space-y-5">

            <PageHeader

                title="Créditos"

                description={
                    usuario?.rol === 'admin'
                        ? 'Consulta y seguimiento de créditos registrados.'
                        : 'Consulta y seguimiento de créditos de tus rutas.'
                }

                actions={

                    <Button
                        variant="secondary"
                        onClick={handleIrAClientes}
                        title="Ir al módulo Clientes"
                    >

                        <Users size={18} />

                        Ir a clientes

                        <ArrowRight size={16} />

                    </Button>

                }

            />


            {/* Modo demostración */}
            {CREDITOS_DEMO_MODE && (

                <div
                    className="
                        rounded-control
                        border border-warning/20
                        bg-warning/10 px-3 py-2
                        text-xs text-warning
                    "
                    role="status"
                >

                    <strong>Modo demostración:</strong>

                    {' '}los registros de esta pantalla
                    son ficticios.

                </div>

            )}


            {/* Error del listado */}
            {isError ? (

                <ErrorState

                    title="Error al cargar los créditos"

                    description={
                        query.error?.response?.status === 403
                            ? 'No tienes permisos para consultar los créditos.'
                            : 'No fue posible consultar los créditos.'
                    }

                    onRetry={() => query.refetch()}

                    isRetrying={query.isFetching}

                />

            ) : (

                <>

                    {!isPending && (

                        <CreditosStats
                            creditos={creditos}
                        />

                    )}


                    <section
                        aria-labelledby="listado-creditos"
                        className="
                            min-w-0 rounded-card
                            border border-border
                            bg-surface shadow-card
                        "
                    >

                        <div className="
                            flex flex-wrap items-center
                            justify-between gap-2
                            px-4 py-4 sm:px-5
                        ">

                            <h2
                                id="listado-creditos"
                                className="
                                    text-base font-semibold
                                    text-text
                                "
                            >

                                Listado de créditos

                            </h2>

                            {!isPending && (

                                <span className="
                                    text-sm text-muted
                                ">

                                    {totalItems}

                                    {' '}

                                    {totalItems === 1
                                        ? 'registro'
                                        : 'registros'
                                    }

                                </span>

                            )}

                        </div>


                        {/* Filtros */}
                        {!isPending && (

                            <div className="
                                border-b border-border
                                px-4 pb-4 sm:px-5
                            ">

                                <CreditosFilters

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

                                    date={date}
                                    onDateChange={
                                        handleDateChange
                                    }

                                    onClear={handleClearFilters}

                                />

                            </div>

                        )}


                        {/* Tabla */}
                        <div className="
                            min-w-0 overflow-x-auto
                        ">

                            <CreditosTable

                                creditos={paginatedData}

                                isLoading={isPending}

                                hasFilters={hasFilters}

                                canManage={canManage}

                                onView={handleVerCredito}

                            />

                        </div>


                        {/* Paginación */}
                        {!isPending && totalItems > 0 && (

                            <div className="
                                border-t border-border
                                px-4 py-3 sm:px-5
                            ">

                                <Pagination

                                    currentPage={currentPage}

                                    totalPages={totalPages}

                                    totalItems={totalItems}

                                    pageSize={pageSize}

                                    onPageChange={goToPage}

                                />

                            </div>

                        )}

                    </section>

                </>

            )}


            {/* Detalle completo */}
            {detalleId !== null && (

                <CreditoDetalleModal

                    key={`${usuario.id}:${detalleId}`}

                    creditoId={detalleId}

                    usuarioId={usuario.id}

                    onClose={handleCerrarDetalle}

                    isDemo={CREDITOS_DEMO_MODE}

                    creditoDemo={creditoDemo}

                />

            )}

        </div>

    )

}

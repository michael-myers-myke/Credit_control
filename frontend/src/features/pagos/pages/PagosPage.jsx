import { useState } from 'react'
import { RefreshCw } from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'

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

    const { usuario } = useAuth()

    return (

        <PagosPageContent
            key={`${usuario?.id}:${usuario?.rol}`}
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
    const {

        currentPage,
        totalPages,
        totalItems,
        paginatedData,
        goToPage,
        resetPage

    } = usePagination(
        filters.filteredRegistros,
        10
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

                        <RefreshCw size={17}/>

                        Actualizar

                    </Button>

                }

            />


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

                            {totalItems} registros encontrados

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

            </section>

        </div>

    )

}
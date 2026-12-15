
import { useState } from 'react'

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

import { RutasStats } from
    '../components/RutasStats'

import { RutasFilters } from
    '../components/RutasFilters'

import { RutasTable } from
    '../components/RutasTable'

import { RutaFormModal } from
    '../components/RutaFormModal'

import { RutaEstadoModal } from
    '../components/RutaEstadoModal'

import { useRutas } from
    '../hooks/useRutas'

import { useRutasFilters } from
    '../hooks/useRutasFilters'


export const RutasPage = () => {

    // 1. Obtener usuario autenticado
    const { usuario } = useAuth()

    const canManage = usuario?.rol === 'admin'


    // 2. Obtener rutas desde el backend
    const {

        data: rutas = [],
        isPending,
        isError,
        error,
        refetch,
        isFetching

    } = useRutas()


    // 3. Administrar filtros
    const {

        search,
        setSearch,

        city,
        setCity,

        status,
        setStatus,

        cityOptions,
        filteredRutas,

        clearFilters

    } = useRutasFilters(rutas)


    // 4. Administrar paginación
    const {

        currentPage,
        totalPages,
        totalItems,
        pageSize,
        paginatedData,
        goToPage,
        resetPage

    } = usePagination(filteredRutas, 10)


    // 5. Administrar modal de creación y edición
    const [isModalOpen, setIsModalOpen] =
        useState(false)


    const [rutaSeleccionada, setRutaSeleccionada] =
        useState(null)


    // 6. Administrar modal de cambio de estado
    const [rutaEstadoSeleccionada, setRutaEstadoSeleccionada] =
        useState(null)


    // Verificar si existen filtros activos
    const hasFilters =

        search.trim() !== '' ||
        city !== 'all' ||
        status !== 'all'


    // 7. Funciones para modificar filtros
    const handleSearchChange = value => {

        setSearch(value)

        resetPage()

    }


    const handleCityChange = value => {

        setCity(value)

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


    // 8. Abrir modal para crear una ruta
    const handleCrearRuta = () => {

        if (!canManage) return


        setRutaSeleccionada(null)

        setIsModalOpen(true)

    }


    // 9. Abrir modal para editar una ruta
    const handleEditarRuta = ruta => {

        if (!canManage) return


        setRutaSeleccionada(ruta)

        setIsModalOpen(true)

    }


    // 10. Cerrar modal de creación y edición
    const handleCerrarModal = () => {

        setIsModalOpen(false)

        setRutaSeleccionada(null)

    }


    // 11. Abrir modal de cambio de estado
    const handleCambiarEstadoRuta = ruta => {

        if (!canManage) return


        if (!ruta || typeof ruta.activa !== 'boolean') {

            return

        }


        setRutaEstadoSeleccionada(ruta)

    }


    // 12. Cerrar modal de cambio de estado
    const handleCerrarEstadoModal = () => {

        setRutaEstadoSeleccionada(null)

    }


    return (

        <div className="space-y-6">

            {/* Encabezado de página */}

            <PageHeader

                title="Rutas"

                description={

                    canManage

                        ? 'Administra las rutas y sus cobradores asignados.'

                        : 'Consulta las rutas que tienes asignadas.'

                }

                actions={

                    canManage && (

                        <Button onClick={handleCrearRuta}>

                            <Plus size={18} />

                            Nueva ruta

                        </Button>

                    )

                }

            />


            {/* Manejo de errores */}

            {isError ? (

                <ErrorState

                    title="Error al cargar las rutas"

                    description={

                        error?.response?.status === 403

                            ? 'No tienes permisos para consultar las rutas.'

                            : 'No fue posible consultar las rutas.'

                    }

                    onRetry={() => refetch()}

                    isRetrying={isFetching}

                />

            ) : (

                <>

                    {/* Estadísticas y filtros */}

                    {!isPending && (

                        <>

                            <RutasStats
                                rutas={rutas}
                            />

                            <RutasFilters

                                search={search}

                                onSearchChange={
                                    handleSearchChange
                                }

                                city={city}

                                onCityChange={
                                    handleCityChange
                                }

                                cityOptions={cityOptions}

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


                    {/* Tabla de rutas */}

                    <RutasTable

                        rutas={paginatedData}

                        isLoading={isPending}

                        hasFilters={hasFilters}

                        canManage={canManage}

                        onEdit={

                            canManage

                                ? handleEditarRuta

                                : undefined

                        }

                        onChangeStatus={

                            canManage

                                ? handleCambiarEstadoRuta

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

                <RutaFormModal

                    key={
                        rutaSeleccionada?.id ?? 'create'
                    }

                    isOpen={isModalOpen}

                    onClose={handleCerrarModal}

                    ruta={rutaSeleccionada}

                />

            )}


            {/* Modal de activación y desactivación */}

            {canManage && rutaEstadoSeleccionada && (

                <RutaEstadoModal

                    key={rutaEstadoSeleccionada.id}

                    isOpen={true}

                    onClose={handleCerrarEstadoModal}

                    ruta={rutaEstadoSeleccionada}

                />

            )}

        </div>

    )

}

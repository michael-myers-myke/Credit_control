
import { Plus } from 'lucide-react'
import { useState } from 'react'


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

import { CiudadesStats } from
    '../components/CiudadesStats'

import { CiudadesFilters } from
    '../components/CiudadesFilters'

import { CiudadesTable } from
    '../components/CiudadesTableTempç'

import { useCiudades } from
    '../hooks/useCiudades'

import { useCiudadesFilters } from
    '../hooks/useCiudadesFilters'

import { CiudadModal } from '../components/CiudadModal'


export const CiudadesPage = () => {

    // 1. Obtener ciudades del backend
    const {
        data: ciudades = [],
        isPending,
        isError,
        error,
        refetch,
        isFetching
    } = useCiudades()


    // 2. Administrar filtros
    const {
        search,
        setSearch,
        country,
        setCountry,
        countryOptions,
        filteredCiudades,
        clearFilters
    } = useCiudadesFilters(ciudades)


    // 3. Administrar paginación
    const {
        currentPage,
        totalPages,
        totalItems,
        pageSize,
        paginatedData,
        goToPage,
        resetPage
    } = usePagination(filteredCiudades, 10)


    const hasFilters =
        search.trim() !== '' ||
        country !== 'all'


    // 4. Funciones para modificar filtros
    const handleSearchChange = value => {

        setSearch(value)
        resetPage()

    }


    const handleCountryChange = value => {

        setCountry(value)
        resetPage()

    }


    const handleClearFilters = () => {

        clearFilters()
        resetPage()

    }

    const [isModalOpen, setIsModalOpen] = useState(false)

    const [ciudadSeleccionada, setCiudadSeleccionada] = useState(null)


    // Abrir modal para crear una ciudad
    const handleCrearCiudad = () => {

        setCiudadSeleccionada(null)

        setIsModalOpen(true)

    }

    // Abrir modal para editar una ciudad
    const handleEditarCiudad = ciudad => {

        setCiudadSeleccionada(ciudad)

        setIsModalOpen(true)

    }

    // Cerrar el modal
    const handleCerrarModal = () => {

        setIsModalOpen(false)

        setCiudadSeleccionada(null)

    }

    return (

        <div className="space-y-6">

            <PageHeader
                title="Ciudades"
                description="Administra las ciudades donde opera tu organización."

                actions={

                    <Button onClick={handleCrearCiudad}>
                        <Plus size={18} />
                        Nueva ciudad
                    </Button>

                }
            />


            {isError ? (

                <ErrorState
                    title="Error al cargar las ciudades"

                    description={
                        error?.response?.status === 403
                            ? 'No tienes permisos para consultar las ciudades.'
                            : 'No fue posible consultar las ciudades.'
                    }

                    onRetry={() => refetch()}
                    isRetrying={isFetching}
                />

            ) : (

                <>

                    {!isPending && (

                        <>

                            <CiudadesStats
                                ciudades={ciudades}
                            />

                            <CiudadesFilters
                                search={search}
                                onSearchChange={handleSearchChange}
                                country={country}
                                onCountryChange={handleCountryChange}
                                countryOptions={countryOptions}
                                onClear={handleClearFilters}
                            />

                        </>

                    )}


                    <CiudadesTable
                        ciudades={paginatedData}
                        isLoading={isPending}
                        hasFilters={hasFilters}
                        onEdit={handleEditarCiudad}
                    />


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

            <CiudadModal
                isOpen={isModalOpen}
                onClose={handleCerrarModal}
                ciudad={ciudadSeleccionada}
            />

        </div>

    )

}


import { Plus } from 'lucide-react'
import { useState } from 'react'
import { UsuarioModal } from '../components/UsuarioModal'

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

import { UsuariosTable } from
  '../components/UsuariosTable'

import { UsuariosStats } from
  '../components/UsuariosStats'

import { UsuariosFilters } from
  '../components/UsuariosFilters'

import { useUsuarios } from
  '../hooks/useUsuarios'

import { useUsuariosFilters } from
  '../hooks/useUsuariosFilters'


export const UsuariosPage = () => {

  // 1. Obtener los usuarios del backend
  const {
    data: usuarios = [],
    isPending,
    isError,
    error,
    refetch,
    isFetching
  } = useUsuarios()


  // 2. Administrar los filtros
  const {
    search,
    setSearch,
    role,
    setRole,
    status,
    setStatus,
    filteredUsuarios,
    clearFilters
  } = useUsuariosFilters(usuarios)


  // 3. Paginar los usuarios filtrados
  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
    resetPage
  } = usePagination(filteredUsuarios, 10)


  const hasFilters =
    search.trim() !== '' ||
    role !== 'all' ||
    status !== 'all'


  // 4. Funciones para cambiar filtros
  const handleSearchChange = value => {
    setSearch(value)
    resetPage()
  }

  const handleRoleChange = value => {
    setRole(value)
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


  // 5. Acciones pendientes del bloque A.4
  const handleEdit = usuario => {
    console.log('Editar usuario:', usuario)
  }

  const handleCreate = () => {
    console.log('Crear usuario')
  }


  const [isModalOpen, setIsModalOpen] = useState(false)

  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null)


  // Abrir modal para crear un usuario
  const handleCrearUsuario = () => {

    setUsuarioSeleccionado(null)

    setIsModalOpen(true)

  }


  // Abrir modal para editar un usuario
  const handleEditarUsuario = (usuario) => {

    setUsuarioSeleccionado(usuario)

    setIsModalOpen(true)

  }


  // Cerrar el modal
  const handleCerrarModal = () => {

    setIsModalOpen(false)

    setUsuarioSeleccionado(null)

  }

  return (
    <div className="space-y-6">

      <PageHeader
        title="Usuarios"
        description="Administra los usuarios del sistema."
        actions={
          <Button onClick={handleCrearUsuario}>
            <Plus size={18} />
            Nuevo usuario
          </Button>
        }
      />


      {isError ? (

        <ErrorState
          title="Error al cargar los usuarios"
          description={
            error.response?.status === 403
              ? 'No tienes permisos para consultar los usuarios.'
              : 'No fue posible consultar los usuarios.'
          }
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />

      ) : (

        <>

          {!isPending && (

            <>

              <UsuariosStats
                usuarios={usuarios}
              />

              <UsuariosFilters
                search={search}
                onSearchChange={handleSearchChange}
                role={role}
                onRoleChange={handleRoleChange}
                status={status}
                onStatusChange={handleStatusChange}
                onClear={handleClearFilters}
              />

            </>

          )}


          <UsuariosTable
            usuarios={paginatedData}
            isLoading={isPending}
            onEdit={handleEditarUsuario}
            hasFilters={hasFilters}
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

          <UsuarioModal
            isOpen={isModalOpen}
            onClose={handleCerrarModal}
            usuario={usuarioSeleccionado}
          />

        </>

      )}

    </div>
  )
}

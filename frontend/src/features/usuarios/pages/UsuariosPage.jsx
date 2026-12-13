
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { UsuarioModal } from '../components/UsuarioModal'
import { UsuarioEstadoModal } from '../components/UsuarioEstadoModal'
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

  const { usuario } = useAuth()

  const currentUserId = usuario?.id ?? null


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


  const [isModalOpen, setIsModalOpen] = useState(false)

  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null)

  const [isEstadoModalOpen, setIsEstadoModalOpen] = useState(false)

  const [usuarioEstadoSeleccionado, setUsuarioEstadoSeleccionado] = useState(null)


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


  // Abrir modal de cambio de estado

  const handleCambiarEstadoUsuario = (usuario) => {

    // Verificar que exista una sesión identificada
    if (currentUserId == null) return

    // Impedir el cambio de estado de la propia cuenta
    if (String(usuario.id) === String(currentUserId)) {
      return
    }

    // Verificar que el estado sea válido
    if (typeof usuario.activo !== 'boolean') {
      return
    }

    setUsuarioEstadoSeleccionado(usuario)

    setIsEstadoModalOpen(true)

  }



  // Cerrar modal de cambio de estado
  const handleCerrarEstadoModal = () => {

    setIsEstadoModalOpen(false)

    setUsuarioEstadoSeleccionado(null)

  }

  const isEditingOwnAccount =
    currentUserId != null &&
    usuarioSeleccionado != null &&
    String(usuarioSeleccionado.id) === String(currentUserId)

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
            onChangeStatus={handleCambiarEstadoUsuario}
            currentUserId={currentUserId}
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
            disableRoleChange={
              currentUserId == null || isEditingOwnAccount
            }
          />

          <UsuarioEstadoModal
            isOpen={isEstadoModalOpen}
            onClose={handleCerrarEstadoModal}
            usuario={usuarioEstadoSeleccionado}
          />

        </>

      )}

    </div>
  )
}

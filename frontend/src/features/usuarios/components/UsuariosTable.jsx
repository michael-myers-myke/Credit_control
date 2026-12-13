
import {
  Pencil,
  UserCheck,
  UserX,
  Lock
} from 'lucide-react'

import {
  DataTable,
  Badge,
  Button
} from '../../../components/ui'

export const UsuariosTable = ({
  usuarios = [],
  isLoading = false,
  onEdit,
  onChangeStatus,
  currentUserId = null,
  hasFilters = false
}) => {

  const columns = [
    {
      key: 'id',
      header: 'ID'
    },
    {
      key: 'nombre',
      header: 'Nombre',

      render: usuario => (
        <div className="flex items-center gap-3">

          <div className="
            size-9 rounded-full
            bg-primary/10 text-primary
            flex items-center justify-center
            font-semibold shrink-0
          ">
            {usuario.nombre?.charAt(0).toUpperCase() || '?'}
          </div>

          <span className="font-medium whitespace-nowrap">
            {usuario.nombre}
          </span>

        </div>
      )
    },
    {
      key: 'email',
      header: 'Correo electrónico'
    },
    {
      key: 'rol',
      header: 'Rol',

      render: usuario => (
        <Badge
          variant={
            usuario.rol === 'admin'
              ? 'info'
              : 'neutral'
          }
        >
          {usuario.rol === 'admin'
            ? 'Administrador'
            : usuario.rol === 'cobrador'
              ? 'Cobrador'
              : usuario.rol
          }
        </Badge>
      )
    },
    {
      key: 'activo',
      header: 'Estado',

      render: usuario => (
        <Badge
          variant={
            usuario.activo === true
              ? 'success'
              : 'neutral'
          }
        >
          {usuario.activo === true
            ? 'Activo'
            : usuario.activo === false
              ? 'Inactivo'
              : 'No disponible'
          }
        </Badge>
      )
    },

    {
      key: 'acciones',
      header: 'Acciones',

      render: usuario => {

        const isCurrentUser =
          currentUserId != null &&
          String(usuario.id) === String(currentUserId)

        const isActive = usuario.activo === true

        const hasValidStatus =
          typeof usuario.activo === 'boolean'

        const isStatusDisabled =
          currentUserId == null ||
          isCurrentUser ||
          !hasValidStatus ||
          !onChangeStatus

        const statusLabel = isCurrentUser
          ? 'No puedes cambiar el estado de tu propia cuenta'
          : currentUserId == null
            ? 'No se pudo identificar tu sesión'
            : !hasValidStatus
              ? 'Estado del usuario no disponible'
              : isActive
                ? `Desactivar ${usuario.nombre}`
                : `Activar ${usuario.nombre}`

        return (

          <div className="flex items-center gap-1">

            {/* Editar usuario */}
            <Button
              variant="ghost"
              onClick={() => onEdit?.(usuario)}
              disabled={!onEdit}
              aria-label={`Editar ${usuario.nombre}`}
              title={`Editar ${usuario.nombre}`}
              className="px-3"
            >
              <Pencil size={17} />
            </Button>

            {/* Cambiar estado */}
            <span title={statusLabel}>

              <Button
                variant="ghost"
                onClick={() => onChangeStatus?.(usuario)}
                disabled={isStatusDisabled}
                aria-label={statusLabel}
                className={`
                            px-3
                            ${isCurrentUser
                    ? 'text-muted'
                    : isActive
                      ? 'text-danger hover:bg-red-50'
                      : 'text-emerald-600 hover:bg-emerald-50'
                  }
                        `}
              >

                {isCurrentUser
                  ? <Lock size={17} />
                  : isActive
                    ? <UserX size={17} />
                    : <UserCheck size={17} />
                }

              </Button>

            </span>

          </div>

        )

      }
    }

  ]

  return (
    <DataTable
      columns={columns}
      data={usuarios}
      isLoading={isLoading}
      emptyTitle={
        hasFilters
          ? 'No se encontraron usuarios'
          : 'No hay usuarios registrados'
      }
      emptyDescription={
        hasFilters
          ? 'Intenta cambiar los filtros de búsqueda.'
          : 'Los usuarios registrados aparecerán aquí.'
      }
    />
  )
}


import { Pencil } from 'lucide-react'

import {
  DataTable,
  Badge,
  Button
} from '../../../components/ui'

export const UsuariosTable = ({
  usuarios = [],
  isLoading = false,
  onEdit,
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

      render: usuario => (
        <Button
          variant="ghost"
          onClick={() => onEdit?.(usuario)}
          disabled={!onEdit}
          aria-label={`Editar ${usuario.nombre}`}
        >
          <Pencil size={17} />
        </Button>
      )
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


import { RotateCcw } from 'lucide-react'

import {
  Card,
  Button,
  SearchInput,
  Select
} from '../../../components/ui'


const roleOptions = [
  { value: 'all', label: 'Todos los roles' },
  { value: 'admin', label: 'Administrador' },
  { value: 'cobrador', label: 'Cobrador' }
]

const statusOptions = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' }
]


export const UsuariosFilters = ({
  search,
  onSearchChange,
  role,
  onRoleChange,
  status,
  onStatusChange,
  onClear
}) => {

  return (
    <Card>

      <div className="
        flex flex-col xl:flex-row
        xl:items-center gap-3
      ">

        <div className="flex-1">

          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder="Buscar por nombre o correo..."
          />

        </div>

        <div className="
          grid grid-cols-1 sm:grid-cols-2
          gap-3 xl:w-96
        ">

          <Select
            value={role}
            onChange={onRoleChange}
            options={roleOptions}
          />

          <Select
            value={status}
            onChange={onStatusChange}
            options={statusOptions}
          />

        </div>

        <Button
          variant="secondary"
          onClick={onClear}
        >
          <RotateCcw size={16} />
          Limpiar
        </Button>

      </div>

    </Card>
  )
}

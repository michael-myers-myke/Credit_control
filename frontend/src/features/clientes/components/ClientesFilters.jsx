
import { RotateCcw } from 'lucide-react'

import {
    Card,
    Button,
    SearchInput,
    Select
} from '../../../components/ui'


const statusOptions = [
    {
        value: 'all',
        label: 'Todos los estados de ruta'
    },
    {
        value: 'active',
        label: 'Rutas activas'
    },
    {
        value: 'inactive',
        label: 'Rutas inactivas'
    }
]


export const ClientesFilters = ({

    search,
    onSearchChange,

    route,
    onRouteChange,
    routeOptions,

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

                {/* Buscador */}

                <div className="flex-1 min-w-0">

                    <SearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Buscar nombre, documento o teléfono..."
                    />

                </div>


                {/* Filtro por ruta */}

                <div className="w-full xl:w-56">

                    <Select
                        value={route}
                        onChange={onRouteChange}
                        options={routeOptions}
                    />

                </div>


                {/* Filtro por estado de ruta */}

                <div className="w-full xl:w-56">

                    <Select
                        value={status}
                        onChange={onStatusChange}
                        options={statusOptions}
                    />

                </div>


                {/* Limpiar filtros */}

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

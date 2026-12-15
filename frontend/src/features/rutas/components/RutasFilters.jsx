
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
        label: 'Todos los estados'
    },
    {
        value: 'active',
        label: 'Activas'
    },
    {
        value: 'inactive',
        label: 'Inactivas'
    }
]


export const RutasFilters = ({

    search,
    onSearchChange,

    city,
    onCityChange,
    cityOptions,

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
                        placeholder="Buscar ruta, ciudad o cobrador..."
                    />

                </div>


                {/* Filtro por ciudad */}

                <div className="w-full xl:w-56">

                    <Select
                        value={city}
                        onChange={onCityChange}
                        options={cityOptions}
                    />

                </div>


                {/* Filtro por estado */}

                <div className="w-full xl:w-48">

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

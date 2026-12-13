
import { MapPin, Pencil } from 'lucide-react'

import {
    DataTable,
    Button
} from '../../../components/ui'


export const CiudadesTable = ({
    ciudades = [],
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
            header: 'Ciudad',

            render: ciudad => (

                <div className="flex items-center gap-3">

                    <div className="
                        size-9 rounded-lg
                        bg-primary/10 text-primary
                        flex items-center justify-center
                        shrink-0
                    ">

                        <MapPin size={18} />

                    </div>

                    <span className="font-medium whitespace-nowrap">

                        {ciudad.nombre}

                    </span>

                </div>

            )

        },

        {
            key: 'pais',
            header: 'País'
        },

        {
            key: 'acciones',
            header: 'Acciones',

            render: ciudad => (

                <Button
                    variant="ghost"
                    onClick={() => onEdit?.(ciudad)}
                    disabled={!onEdit}
                    aria-label={`Editar ${ciudad.nombre}`}
                    title={`Editar ${ciudad.nombre}`}
                    className="px-3"
                >

                    <Pencil size={17} />

                </Button>

            )

        }

    ]


    return (

        <DataTable
            columns={columns}
            data={ciudades}
            isLoading={isLoading}

            emptyTitle={
                hasFilters
                    ? 'No se encontraron ciudades'
                    : 'No hay ciudades registradas'
            }

            emptyDescription={
                hasFilters
                    ? 'Intenta cambiar los filtros de búsqueda.'
                    : 'Las ciudades registradas aparecerán aquí.'
            }
        />

    )

}

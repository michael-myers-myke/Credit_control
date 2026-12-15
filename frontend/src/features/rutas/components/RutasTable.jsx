
import {
    Route,
    Pencil,
    CircleCheck,
    CirclePause
} from 'lucide-react'

import {
    DataTable,
    Badge,
    Button
} from '../../../components/ui'


export const RutasTable = ({

    rutas = [],
    isLoading = false,
    hasFilters = false,
    canManage = false,
    onEdit,
    onChangeStatus

}) => {

    const columns = [

        {
            key: 'id',
            header: 'ID'
        },

        {
            key: 'nombre',
            header: 'Nombre de la ruta',

            render: ruta => (

                <div className="flex items-center gap-3">

                    <div className="
                        size-10 rounded-lg shrink-0
                        bg-primary/10 text-primary
                        flex items-center justify-center
                    ">

                        <Route size={20} />

                    </div>

                    <span className="font-medium whitespace-nowrap">

                        {ruta.nombre}

                    </span>

                </div>

            )
        },

        {
            key: 'ciudad',
            header: 'Ciudad',

            render: ruta => (

                <div>

                    <p className="font-medium whitespace-nowrap">

                        {ruta.ciudad}

                    </p>

                    <p className="text-xs text-muted mt-1">

                        {ruta.pais}

                    </p>

                </div>

            )
        },

        {
            key: 'cobrador',
            header: 'Cobrador asignado',

            render: ruta => (

                <span className="whitespace-nowrap">

                    {ruta.cobrador ?? 'Sin asignar'}

                </span>

            )
        },

        {
            key: 'activa',
            header: 'Estado',

            render: ruta => (

                <Badge
                    variant={
                        ruta.activa === true
                            ? 'success'
                            : 'neutral'
                    }
                >

                    {ruta.activa === true
                        ? 'Activa'
                        : ruta.activa === false
                            ? 'Inactiva'
                            : 'No disponible'
                    }

                </Badge>

            )
        }

    ]


    // Mostrar acciones únicamente al administrador
    if (canManage) {

        columns.push({

            key: 'acciones',
            header: 'Acciones',

            render: ruta => {

                const isActive = ruta.activa === true

                const hasValidStatus =
                    typeof ruta.activa === 'boolean'

                const statusLabel = !hasValidStatus
                    ? 'Estado no disponible'
                    : isActive
                        ? `Desactivar ${ruta.nombre}`
                        : `Activar ${ruta.nombre}`


                return (

                    <div className="flex items-center gap-1">

                        {/* Editar ruta */}

                        <Button
                            variant="ghost"
                            disabled={!onEdit}
                            onClick={() => onEdit?.(ruta)}
                            aria-label={`Editar ${ruta.nombre}`}
                            title={`Editar ${ruta.nombre}`}
                            className="px-3"
                        >

                            <Pencil size={17} />

                        </Button>


                        {/* Cambiar estado */}

                        <Button
                            variant="ghost"
                            disabled={
                                !onChangeStatus ||
                                !hasValidStatus
                            }
                            onClick={() =>
                                onChangeStatus?.(ruta)
                            }
                            aria-label={statusLabel}
                            title={statusLabel}
                            className={`
                                px-3
                                ${isActive
                                    ? 'text-danger'
                                    : 'text-success'
                                }
                            `}
                        >

                            {isActive
                                ? <CirclePause size={17} />
                                : <CircleCheck size={17} />
                            }

                        </Button>

                    </div>

                )

            }

        })

    }


    return (

        <DataTable
            columns={columns}
            data={rutas}
            isLoading={isLoading}
            emptyTitle={
                hasFilters
                    ? 'No se encontraron rutas'
                    : 'No hay rutas registradas'
            }
            emptyDescription={
                hasFilters
                    ? 'Intenta cambiar los filtros de búsqueda.'
                    : 'Las rutas disponibles aparecerán aquí.'
            }
        />

    )

}

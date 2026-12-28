
import {
    UserRound,
    Eye,
    Pencil,
    Wallet
} from 'lucide-react'

import {
    DataTable,
    Badge,
    Button
} from '../../../components/ui'


export const ClientesTable = ({

    clientes = [],
    isLoading = false,
    hasFilters = false,
    canManage = false,
    onView,
    onEdit,
    onChangeStatus,
    changingStatus,
    onCreateCredit

}) => {

    const columns = [

        {
            key: 'id',
            header: 'ID'
        },

        {
            key: 'nombre',
            header: 'Cliente / Documento',

            render: cliente => (

                <div className="flex items-center gap-3">

                    <div className="
                        size-10 rounded-lg shrink-0
                        bg-primary/10 text-primary
                        flex items-center justify-center
                    ">

                        <UserRound size={20} />

                    </div>

                    <div>

                        <p className="font-medium whitespace-nowrap">

                            {cliente.nombre}

                        </p>

                        <p className="text-xs text-muted mt-1">

                            {cliente.documento}

                        </p>

                    </div>

                </div>

            )
        },

        {
            key: 'telefono',
            header: 'Teléfono',

            render: cliente => (

                <span className="whitespace-nowrap">

                    {cliente.telefono || 'Sin teléfono'}

                </span>

            )
        },

        {
            key: 'ruta',
            header: 'Ruta / Ciudad',

            render: cliente => (

                <div>

                    <p className="font-medium whitespace-nowrap">

                        {cliente.ruta}

                    </p>

                    <p className="text-xs text-muted mt-1">

                        {cliente.ciudad ?? 'Sin ciudad'}

                    </p>

                </div>

            )
        },

        {
            key: 'ruta_activa',
            header: 'Estado de ruta',

            render: cliente => (

                <Badge
                    variant={
                        cliente.ruta_activa === true
                            ? 'success'
                            : 'neutral'
                    }
                >

                    {cliente.ruta_activa === true
                        ? 'Activa'
                        : cliente.ruta_activa === false
                            ? 'Inactiva'
                            : 'No disponible'
                    }

                </Badge>

            )
        }

    ]


    // Acciones disponibles según los permisos
    if (canManage) {

        columns.push({

            key: 'acciones',
            header: 'Acciones',

            render: cliente => {

                const canEdit =
                    cliente.activo !== false &&
                    cliente.ruta_activa === true &&
                    typeof onEdit === 'function'

                const editLabel =
                    cliente.activo === false ? 'Cliente deshabilitado' :
                    cliente.ruta_activa !== true
                        ? 'Edición no disponible para esta ruta'
                        : !onEdit
                            ? 'Edición próximamente'
                            : `Editar ${cliente.nombre}`


                const canCreateCredit =
                    cliente.activo !== false &&
                    cliente.ruta_activa === true &&
                    typeof onCreateCredit === 'function'

                const creditLabel =
                    cliente.activo === false ? 'Cliente deshabilitado' :
                    cliente.ruta_activa !== true
                        ? 'Acción no disponible para esta ruta'
                        : `Nuevo crédito para ${cliente.nombre}`

                return (

                    <div className="flex items-center gap-1">

                        {/* Consultar detalle */}

                        <Button
                            variant="ghost"
                            disabled={!onView}
                            onClick={() => onView?.(cliente)}
                            aria-label={`Ver ${cliente.nombre}`}
                            title={
                                onView
                                    ? `Ver ${cliente.nombre}`
                                    : 'Detalle próximamente'
                            }
                            className="px-3"
                        >

                            <Eye size={17} />

                        </Button>


                        {/* Editar cliente */}

                        <Button
                            variant="ghost"
                            disabled={!canEdit}
                            onClick={() => {

                                if (canEdit) {

                                    onEdit(cliente)

                                }

                            }}
                            aria-label={editLabel}
                            title={editLabel}
                            className="px-3"
                        >

                            <Pencil size={17} />

                        </Button>



                        {/* Nuevo crédito */}

                        <Button
                            type="button"
                            variant="ghost"
                            disabled={!canCreateCredit}
                            onClick={() => {

                                if (canCreateCredit) {

                                    onCreateCredit(cliente)

                                }

                            }}
                            aria-label={creditLabel}
                            title={creditLabel}
                            className="px-3"
                        >

                            <Wallet
                                size={17}
                                className="shrink-0"
                                aria-hidden="true"
                            />

                        </Button>

                        {onChangeStatus && typeof cliente.activo === 'boolean' && (
                            <Button
                                variant="ghost"
                                disabled={changingStatus}
                                onClick={() => onChangeStatus(cliente)}
                                className={cliente.activo ? 'text-danger' : 'text-primary'}
                                aria-label={`${cliente.activo ? 'Deshabilitar' : 'Reactivar'} a ${cliente.nombre}, documento ${cliente.documento}`}
                            >
                                {cliente.activo ? 'Deshabilitar' : 'Reactivar'}
                            </Button>
                        )}
                    </div>

                )

            }

        })

    }


    return (

        <DataTable
            columns={columns}
            data={clientes}
            isLoading={isLoading}
            emptyTitle={
                hasFilters
                    ? 'No se encontraron clientes'
                    : 'No hay clientes registrados'
            }
            emptyDescription={
                hasFilters
                    ? 'Intenta cambiar los filtros de búsqueda.'
                    : 'Los clientes disponibles aparecerán aquí.'
            }
        />

    )

}

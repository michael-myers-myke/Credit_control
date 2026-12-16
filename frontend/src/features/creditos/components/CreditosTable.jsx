
import { Eye } from 'lucide-react'

import {
    DataTable,
    Badge,
    Button
} from '../../../components/ui'

import {
    formatMonto,
    formatFecha,
    formatPeriodicidad,
    obtenerConfigEstado
} from '../utils/creditoFormatters'


export const CreditosTable = ({

    creditos = [],
    isLoading = false,
    hasFilters = false,
    canManage = false,
    onView

}) => {

    // 1. Configuración de las columnas

    const columns = [

        // Cliente e identificador del crédito

        {
            key: 'cliente',
            header: 'Cliente',

            render: credito => (

                <div className="min-w-0">

                    <p className="
                        text-sm font-medium
                        text-text whitespace-nowrap
                    ">

                        {credito.cliente ?? 'Sin cliente'}

                    </p>

                    <p className="
                        mt-0.5 text-xs
                        text-muted whitespace-nowrap
                    ">

                        Crédito #{credito.id}

                    </p>

                </div>

            )
        },


        // Ruta y ciudad

        {
            key: 'ruta',
            header: 'Ruta / Ciudad',

            render: credito => (

                <div className="min-w-0">

                    <p className="
                        text-sm font-medium
                        text-text whitespace-nowrap
                    ">

                        {credito.ruta ?? 'Sin ruta'}

                    </p>

                    <p className="
                        mt-0.5 text-xs
                        text-muted whitespace-nowrap
                    ">

                        {credito.ciudad ?? 'Sin ciudad'}

                    </p>

                    {credito.ruta_activa === false && (

                        <p className="
                            mt-0.5 text-xs
                            font-medium text-muted
                        ">

                            Ruta inactiva

                        </p>

                    )}

                </div>

            )
        },


        // Capital registrado

        {
            key: 'monto',
            header: 'Capital',

            render: credito => (

                <span className="
                    text-sm font-semibold
                    text-text tabular-nums
                    whitespace-nowrap
                ">

                    {formatMonto(credito.monto)}

                </span>

            )
        },


        // Cuotas y periodicidad

        {
            key: 'num_cuotas',
            header: 'Cuotas',

            render: credito => (

                <div>

                    <p className="
                        text-sm font-medium
                        text-text whitespace-nowrap
                    ">

                        {credito.num_cuotas ?? '—'}

                        {' '}

                        {credito.num_cuotas === 1
                            ? 'cuota'
                            : 'cuotas'
                        }

                    </p>

                    <p className="
                        mt-0.5 text-xs
                        text-muted whitespace-nowrap
                    ">

                        {formatPeriodicidad(
                            credito.periodicidad
                        )}

                    </p>

                </div>

            )
        },


        // Fecha de desembolso

        {
            key: 'fecha_desembolso',
            header: 'Fecha',

            render: credito => (

                <span className="
                    text-sm text-text
                    tabular-nums whitespace-nowrap
                ">

                    {formatFecha(
                        credito.fecha_desembolso
                    )}

                </span>

            )
        },


        // Estado del crédito

        {
            key: 'estado',
            header: 'Estado',

            render: credito => {

                const estado = obtenerConfigEstado(credito)

                return (

                    <Badge variant={estado.variant}>

                        {estado.label}

                    </Badge>

                )

            }
        }

    ]


    // 2. Acciones disponibles según permisos


    if (canManage) {

        columns.push({

            key: 'acciones',
            header: 'Acciones',

            render: credito => (

                <Button
                    type="button"
                    variant="ghost"
                    disabled={!onView}
                    onClick={() => onView?.(credito)}
                    aria-label={`Ver crédito ${credito.id}`}
                    title={`Ver crédito ${credito.id}`}
                    className="px-3"
                >

                    <Eye
                        size={18}
                        strokeWidth={1.8}
                        className="shrink-0"
                        aria-hidden="true"
                    />

                </Button>

            )

        })

    }



    // 3. Renderizar tabla reutilizable


    return (

        <DataTable

            columns={columns}

            data={creditos}

            rowKey="id"

            isLoading={isLoading}

            density="compact"

            embedded={true}

            emptyTitle={
                hasFilters
                    ? 'No se encontraron créditos'
                    : 'No hay créditos registrados'
            }

            emptyDescription={
                hasFilters
                    ? 'Intenta cambiar los filtros de búsqueda.'
                    : 'Los registros disponibles aparecerán aquí.'
            }

        />

    )


}

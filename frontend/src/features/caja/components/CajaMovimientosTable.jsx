import {
    ArrowDownLeft,
    ArrowUpRight,
    ArrowLeftRight,
    UserRound,
    History
} from 'lucide-react'

import {
    Card,
    DataTable,
    Pagination
} from '../../../components/ui'

import {
    usePagination
} from '../../../hooks/usePagination'

import {
    TIPOS_MOVIMIENTO
} from '../utils/cajaConfig'

import {
    formatMontoCaja,
    formatFechaCaja
} from '../utils/cajaFormatters'


export const CajaMovimientosTable = ({
    movimientos = [],
    loading = false
}) => {

    const pag = usePagination(movimientos, 10)


    // Configuración de columnas

    const columns = [

        {
            key: 'fecha',

            header: 'Fecha',

            render: movimiento => (

                <span className="
                    text-sm text-muted
                    whitespace-nowrap
                ">

                    {formatFechaCaja(movimiento.fecha)}

                </span>

            )
        },

        {
            key: 'tipo',

            header: 'Tipo',

            render: movimiento => {

                const config =
                    TIPOS_MOVIMIENTO[movimiento.tipo]

                const Icon = !config
                    ? ArrowLeftRight
                    : config.signo === '-'
                        ? ArrowUpRight
                        : ArrowDownLeft

                return (

                    <div className={`
                        flex items-center gap-2
                        font-medium
                        whitespace-nowrap
                        ${config?.color ?? 'text-muted'}
                    `}>

                        <Icon
                            size={16}
                            aria-hidden="true"
                        />

                        {config?.label ?? movimiento.tipo}

                    </div>

                )

            }
        },

        {
            key: 'descripcion',

            header: 'Descripción',

            render: movimiento => (

                <p className="
                    min-w-40 max-w-xs
                    text-sm text-text
                    whitespace-normal
                    break-words
                ">

                    {movimiento.descripcion?.trim() || '—'}

                </p>

            )
        },

        {
            key: 'registrado_por',

            header: 'Registrado por',

            render: movimiento => (

                <div className="
                    flex items-center gap-2
                    text-sm text-muted
                ">

                    <UserRound
                        size={16}
                        className="shrink-0"
                        aria-hidden="true"
                    />

                    <span>

                        {movimiento.registrado_por ?? '—'}

                    </span>

                </div>

            )
        },

        {
            key: 'monto',

            header: (
                <span className="block text-right">
                    Monto
                </span>
            ),

            render: movimiento => {

                const config =
                    TIPOS_MOVIMIENTO[movimiento.tipo]

                const monto =
                    formatMontoCaja(movimiento.monto)

                return (

                    <span className={`
                        block text-right
                        font-semibold
                        tabular-nums
                        whitespace-nowrap
                        ${config?.color ?? 'text-text'}
                    `}>

                        {monto !== '—' && config?.signo}

                        {monto}

                    </span>

                )

            }
        }

    ]


    return (

        <Card className="min-w-0">

            <section
                aria-labelledby="caja-movimientos-title"
                aria-busy={loading}
                className="space-y-5"
            >

                {/* Encabezado */}

                <div className="
                    flex items-center
                    justify-between gap-3
                ">

                    <div className="
                        flex items-center gap-3
                    ">

                        <span className="
                            size-10
                            shrink-0
                            flex items-center justify-center
                            rounded-control
                            bg-primary/10 text-primary
                        ">

                            <History
                                size={20}
                                aria-hidden="true"
                            />

                        </span>

                        <div>

                            <h2
                                id="caja-movimientos-title"
                                className="
                                    text-base
                                    font-semibold text-text
                                "
                            >

                                Historial de movimientos

                            </h2>

                            <p className="
                                text-sm text-muted
                            ">

                                Movimientos de la ruta y fecha
                                seleccionadas.

                            </p>

                        </div>

                    </div>


                    {/* Contador */}

                    {!loading && (

                        <span className="
                            inline-flex items-center
                            justify-center
                            min-w-8
                            px-3 py-1
                            rounded-full
                            bg-primary/10
                            text-primary
                            text-sm font-semibold
                        ">

                            {pag.totalItems}

                        </span>

                    )}

                </div>


                {/* Tabla */}

                <DataTable
                    columns={columns}
                    data={pag.paginatedData}
                    rowKey="id"
                    isLoading={loading}
                    embedded
                    density="compact"
                    emptyTitle="Sin movimientos"
                    emptyDescription="
                        No hay movimientos registrados
                        para la ruta y fecha seleccionadas.
                    "
                />


                {/* Paginación */}

                {!loading && pag.totalItems > 0 && (

                    <Pagination
                        currentPage={pag.currentPage}
                        totalPages={pag.totalPages}
                        totalItems={pag.totalItems}
                        pageSize={pag.pageSize}
                        onPageChange={pag.goToPage}
                    />

                )}

            </section>

        </Card>

    )

}
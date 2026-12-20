import {

    History,

    UserRound,

    Eye,

    CalendarDays

} from 'lucide-react'

import {

    Card,

    Button,

    DataTable,

    Pagination

} from '../../../components/ui'

import {
    usePagination
} from '../../../hooks/usePagination'

import {

    CIERRES_PAGE_SIZE,

    obtenerEstadoCierre

} from '../utils/cierreConfig'

import {

    formatFechaCierre,

    formatMontoCierre

} from '../utils/cierreFormatters'

import {
    CierreEstadoBadge
} from './CierreEstadoBadge'


// ==========================================
// HISTORIAL DE CIERRES
// ==========================================

export const CierresTable = ({

    cierres = [],

    loading = false,

    onVerDetalle

}) => {


    // Paginación

    const pag = usePagination(

        cierres,

        CIERRES_PAGE_SIZE

    )


    // ==========================================
    // CONFIGURACIÓN DE COLUMNAS
    // ==========================================

    const columns = [


        // Fecha operativa

        {

            key: 'fecha',

            header: 'Fecha',

            render: cierre => (

                <div className="
                    flex items-center gap-2
                    text-sm text-text
                    whitespace-nowrap
                ">

                    <CalendarDays

                        size={16}

                        className="
                            shrink-0 text-muted
                        "

                        aria-hidden="true"

                    />

                    <span className="font-medium">

                        {formatFechaCierre(
                            cierre.fecha
                        )}

                    </span>

                </div>

            )

        },


        // Responsable

        {

            key: 'cerrado_por',

            header: 'Cerrado por',

            render: cierre => (

                <div className="
                    flex items-center gap-2
                    text-sm text-muted
                ">

                    <UserRound

                        size={16}

                        className="shrink-0"

                        aria-hidden="true"

                    />

                    <span className="
                        min-w-24
                        max-w-48
                        whitespace-normal
                        break-words
                    ">

                        {cierre.cerrado_por}

                    </span>

                </div>

            )

        },


        // Saldo final

        {

            key: 'caja_final',

            header: (

                <span className="
                    block text-right
                ">

                    Saldo final

                </span>

            ),

            render: cierre => (

                <span className="
                    block
                    text-right
                    font-semibold
                    text-text
                    tabular-nums
                    whitespace-nowrap
                ">

                    {formatMontoCierre(
                        cierre.caja_final
                    )}

                </span>

            )

        },


        // Estado del registro

        {

            key: 'estado',

            header: 'Estado',

            render: cierre => (

                <CierreEstadoBadge

                    estado={
                        obtenerEstadoCierre(cierre)
                    }

                />

            )

        },


        // Acciones

        {

            key: 'acciones',

            header: (

                <span className="
                    block text-center
                ">

                    Acciones

                </span>

            ),

            render: cierre => (

                <div className="
                    flex items-center
                    justify-center
                ">

                    <Button

                        variant="ghost"

                        className="px-3"

                        onClick={() =>
                            onVerDetalle(cierre)
                        }

                        title="Ver detalle"

                        aria-label={`
                            Ver detalle del cierre
                            ${cierre.id}
                            del ${formatFechaCierre(cierre.fecha)}
                        `}

                    >

                        <Eye
                            size={18}
                            aria-hidden="true"
                        />

                    </Button>

                </div>

            )

        }

    ]


    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <Card className="min-w-0">

            <section

                aria-labelledby="cierres-historial-title"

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
                        min-w-0
                    ">

                        <span className="
                            size-10
                            shrink-0
                            flex items-center justify-center
                            rounded-control
                            bg-primary/10
                            text-primary
                        ">

                            <History
                                size={20}
                                aria-hidden="true"
                            />

                        </span>


                        <div>

                            <h2

                                id="cierres-historial-title"

                                className="
                                    text-base
                                    font-semibold text-text
                                "

                            >

                                Historial de cierres

                            </h2>


                            <p className="
                                text-sm text-muted
                            ">

                                Consulta los cierres registrados
                                para esta ruta.

                            </p>

                        </div>

                    </div>


                    {/* Contador de registros */}

                    {!loading && (

                        <span className="
                            inline-flex
                            items-center justify-center
                            shrink-0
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

                    emptyTitle="Sin cierres registrados"

                    emptyDescription="
                        Todavía no existen cierres
                        para la ruta seleccionada.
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
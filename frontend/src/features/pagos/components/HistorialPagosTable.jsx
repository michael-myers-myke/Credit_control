import {
    DataTable,
    Badge
} from '../../../components/ui'

import {
    formatMonto,
    formatFechaPago,
    formatMetodoPago
} from '../utils/pagoFormatters'


export const HistorialPagosTable = ({
    pagos = [],
    isLoading = false,
    hasFilters = false,
    modoDetalle = false
}) => {

    const columns = [

        {
            key: 'cliente',

            header: modoDetalle
                ? 'Pago'
                : 'Cliente',

            render: pago => (

                <div className="whitespace-nowrap">

                    {!modoDetalle && (

                        <p className="font-medium text-text">
                            {pago.cliente}
                        </p>

                    )}

                    <p className={
                        modoDetalle
                            ? 'text-sm font-medium text-text'
                            : 'text-xs text-muted'
                    }>
                        Pago #{pago.id}
                    </p>

                </div>

            )
        },

        ...(!modoDetalle ? [

            {
                key: 'ruta',
                header: 'Ruta / Ciudad',

                render: pago => (

                    <div className="whitespace-nowrap">

                        <p className="text-sm text-text">
                            {pago.ruta}
                        </p>

                        <p className="text-xs text-muted">
                            {pago.ciudad}
                        </p>

                    </div>

                )
            }

        ] : []),

        {
            key: 'credito_id',

            header: modoDetalle
                ? 'Cuota'
                : 'Crédito / Cuota',

            render: pago => (

                <div className="whitespace-nowrap">

                    {!modoDetalle && (

                        <p>
                            Crédito #{pago.credito_id}
                        </p>

                    )}

                    <p className={
                        modoDetalle
                            ? 'text-sm text-text'
                            : 'text-xs text-muted'
                    }>
                        Cuota #{pago.numero_cuota}
                    </p>

                </div>

            )
        },

        {
            key: 'monto',
            header: 'Monto',

            render: pago => (

                <span className="
                    text-success font-semibold
                    whitespace-nowrap tabular-nums
                ">
                    {formatMonto(pago.monto)}
                </span>

            )
        },

        {
            key: 'metodo_pago',
            header: 'Método',

            render: pago => (

                <Badge variant="neutral">
                    {formatMetodoPago(pago.metodo_pago)}
                </Badge>

            )
        },

        {
            key: 'cobrador',
            header: 'Registrado por',

            render: pago => (

                <span className="whitespace-nowrap">
                    {pago.cobrador ?? 'No disponible'}
                </span>

            )
        },

        {
            key: 'fecha_pago',
            header: 'Fecha y hora',

            render: pago => (

                <span className="whitespace-nowrap">
                    {formatFechaPago(pago.fecha_pago)}
                </span>

            )
        }

    ]


    return (

        <DataTable
            columns={columns}
            data={pagos}
            rowKey="id"
            isLoading={isLoading}
            density="compact"
            embedded={true}
            emptyTitle={
                hasFilters
                    ? 'No se encontraron pagos'
                    : 'No hay pagos registrados'
            }
            emptyDescription={
                hasFilters
                    ? 'Intenta modificar los filtros.'
                    : modoDetalle
                        ? 'Este crédito todavía no tiene pagos registrados.'
                        : 'Los pagos registrados aparecerán aquí.'
            }
        />

    )

}
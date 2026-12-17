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
    hasFilters = false
}) => {

    const columns = [

        {
            key: 'cliente',
            header: 'Cliente',

            render: pago => (

                <div className="whitespace-nowrap">

                    <p className="font-medium text-text">
                        {pago.cliente}
                    </p>

                    <p className="text-xs text-muted">
                        Pago #{pago.id}
                    </p>

                </div>

            )
        },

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
        },

        {
            key: 'credito_id',
            header: 'Crédito / Cuota',

            render: pago => (

                <div className="whitespace-nowrap">

                    <p>Crédito #{pago.credito_id}</p>

                    <p className="text-xs text-muted">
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
                    : 'Los pagos registrados aparecerán aquí.'
            }
        />

    )

}
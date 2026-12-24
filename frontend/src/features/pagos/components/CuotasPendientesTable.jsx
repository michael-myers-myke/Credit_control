import {
    DataTable,
    Badge,
    Button
} from '../../../components/ui'

import {
    formatMonto,
    formatFecha,
    obtenerConfigEstadoCuota
} from '../utils/pagoFormatters'


export const CuotasPendientesTable = ({
    cuotas = [],
    isLoading = false,
    hasFilters = false,
    onRegistrarPago,
    registroDeshabilitado = false
}) => {

    const columns = [

        {
            key: 'cliente',
            header: 'Cliente',

            render: cuota => (

                <div className="whitespace-nowrap">

                    <p className="font-medium text-text">
                        {cuota.cliente}
                        {cuota.vence_hoy && (
                            <span className="ml-2 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-green-800">Hoy</span>
                        )}
                    </p>

                    <p className="text-xs text-muted">
                        Crédito #{cuota.credito_id}
                    </p>

                </div>

            )
        },

        {
            key: 'ruta',
            header: 'Ruta / Ciudad',

            render: cuota => (

                <div className="whitespace-nowrap">

                    <p className="text-sm text-text">
                        {cuota.ruta}
                    </p>

                    <p className="text-xs text-muted">
                        {cuota.ciudad}
                    </p>

                    {cuota.ruta_activa === false && (

                        <p className="text-xs text-muted">
                            Ruta inactiva
                        </p>

                    )}

                </div>

            )
        },

        {
            key: 'numero_cuota',
            header: 'Cuota',

            render: cuota => (

                <span className="whitespace-nowrap">
                    #{cuota.numero_cuota}
                </span>

            )
        },

        {
            key: 'fecha_vencimiento',
            header: 'Vencimiento',

            render: cuota => (

                <span className="whitespace-nowrap">
                    {formatFecha(cuota.fecha_vencimiento)}
                </span>

            )
        },

        {
            key: 'valor',
            header: 'Valor',

            render: cuota => (

                <span className="whitespace-nowrap tabular-nums">
                    {formatMonto(cuota.valor)}
                </span>

            )
        },

        {
            key: 'total_pagado',
            header: 'Abonado',

            render: cuota => (

                <span className="
                    whitespace-nowrap
                    tabular-nums text-success
                ">
                    {formatMonto(cuota.total_pagado)}
                </span>

            )
        },

        {
            key: 'saldo_pendiente',
            header: 'Saldo',

            render: cuota => (

                <span className="
                    whitespace-nowrap
                    tabular-nums font-semibold
                ">
                    {formatMonto(cuota.saldo_pendiente)}
                </span>

            )
        },

        {
            key: 'estado',
            header: 'Estado',

            render: cuota => {

                const estado =
                    obtenerConfigEstadoCuota(cuota)

                return (

                    <Badge variant={estado.variant}>
                        {estado.label}
                    </Badge>

                )

            }
        },

        {
            key: 'acciones',
            header: 'Acciones',

            render: cuota => (

                <Button
                    variant="secondary"
                    disabled={
                        registroDeshabilitado ||
                        cuota.ruta_activa !== true ||
                        Number(cuota.saldo_pendiente) <= 0
                    }
                    onClick={() => onRegistrarPago(cuota)}
                >
                    Registrar pago
                </Button>

            )
        }

    ]


    return (

        <DataTable
            columns={columns}
            data={cuotas}
            rowKey="cuota_id"
            isLoading={isLoading}
            density="compact"
            embedded={true}
            emptyTitle={
                hasFilters
                    ? 'No se encontraron cuotas'
                    : 'No hay cuotas pendientes'
            }
            emptyDescription={
                hasFilters
                    ? 'Intenta modificar los filtros.'
                    : 'Las cuotas pendientes aparecerán aquí.'
            }
        />

    )

}
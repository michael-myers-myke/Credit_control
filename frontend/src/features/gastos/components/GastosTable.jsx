import {
    Ellipsis,
    Ban,
    Receipt,
    MapPin,
    Tag,
    CalendarDays,
    UserRound,
    ShieldCheck,
    Clock
} from 'lucide-react'

import {
    Badge,
    Button,
    DataTable
} from '../../../components/ui'

import {
    formatFecha,
    formatFechaHora,
    formatMonto
} from '../utils/gastoFormatters'


// ========================================
// FORMATEAR ESTADO
// ========================================

const EstadoGasto = ({ estado }) => {

    return (

        <Badge
            variant={
                estado === 'vigente'
                    ? 'success'
                    : 'neutral'
            }
        >
            {estado === 'vigente'
                ? 'Vigente'
                : estado === 'anulado'
                    ? 'Anulado'
                    : estado ?? 'Desconocido'}
        </Badge>

    )
}


// ========================================
// FORMATEAR CATEGORÍA
// ========================================

const formatCategoria = categoria => {

    if (!categoria) return 'Sin categoría'

    const texto = categoria.trim()

    if (!texto) return 'Sin categoría'

    return (
        texto.charAt(0).toUpperCase() +
        texto.slice(1).toLowerCase()
    )
}


// ========================================
// TABLA DE GASTOS
// ========================================

export const GastosTable = ({
    gastos = [],
    isLoading,
    hasFilters,
    puedeAnular,
    onAnular,
    onDetalle
}) => {

    const columns = [

        {
            key: 'descripcion',
            header: 'Descripción',

            render: gasto => (

                <div className="min-w-40">

                    <p className="font-medium break-words">
                        {gasto.descripcion}
                    </p>

                    <p className="text-xs text-muted mt-1">
                        #{gasto.id} · {formatFecha(gasto.fecha)}
                    </p>

                </div>

            )
        },

        {
            key: 'ruta',
            header: 'Ruta',

            render: gasto => (

                <div>

                    <p>{gasto.ruta}</p>

                    {gasto.ruta_activa === false && (

                        <span className="text-xs text-muted">
                            Ruta inactiva
                        </span>

                    )}

                </div>

            )
        },

        {
            key: 'categoria',
            header: 'Categoría',

            render: gasto =>
                formatCategoria(gasto.categoria)
        },

        {
            key: 'monto',
            header: 'Monto',

            render: gasto => (

                <span className="
                    font-semibold whitespace-nowrap
                    tabular-nums
                ">
                    {formatMonto(gasto.monto)}
                </span>

            )
        },

        {
            key: 'estado',
            header: 'Estado',

            render: gasto => (
                <EstadoGasto estado={gasto.estado} />
            )
        },

        {
            key: 'acciones',
            header: 'Acción',

            render: gasto => (

                <div className="flex items-center gap-1">

                    <Button
                        variant="ghost"
                        className="!px-2"
                        onClick={() => onDetalle(gasto)}
                        aria-label={`Ver detalle del gasto ${gasto.id}`}
                        title="Ver detalle"
                    >
                        <Ellipsis size={19} />
                    </Button>

                    {puedeAnular &&
                        gasto.estado === 'vigente' &&
                        gasto.ruta_activa === true && (

                            <Button
                                variant="ghost"
                                className="!px-2 text-danger"
                                onClick={() => onAnular(gasto)}
                                aria-label={`Anular gasto ${gasto.id}`}
                                title="Anular gasto"
                            >
                                <Ban size={18} />
                            </Button>

                        )}

                </div>

            )
        }
    ]


    return (

        <DataTable
            columns={columns}
            data={gastos}
            rowKey="id"
            density="compact"
            isLoading={isLoading}
            emptyTitle={
                hasFilters
                    ? 'No se encontraron gastos'
                    : 'No hay gastos registrados'
            }
            emptyDescription={
                hasFilters
                    ? 'Modifica los filtros de consulta.'
                    : 'Los gastos autorizados aparecerán aquí.'
            }
        />

    )
}


// ========================================
// CAMPO DE INFORMACIÓN
// ========================================

const DetalleCampo = ({
    icon: Icon,
    label,
    value
}) => (

    <div className="
        flex items-start gap-3
        rounded-control border border-border
        bg-surface p-3
    ">

        <div className="
            flex items-center justify-center
            size-9 shrink-0 rounded-control
            bg-primary/10 text-primary
        ">

            <Icon size={18} aria-hidden="true" />

        </div>

        <div className="min-w-0 flex-1">

            <dt className="text-xs text-muted">
                {label}
            </dt>

            <dd className="
                mt-1 text-sm font-medium
                text-text break-words
            ">
                {value ?? 'No disponible'}
            </dd>

        </div>

    </div>

)


// ========================================
// DETALLE DEL GASTO
// ========================================

export const GastoDetalle = ({ gasto }) => {

    const anulado = gasto.estado === 'anulado'


    return (

        <div className="space-y-5">

            {/* Resumen principal */}

            <section className="
                rounded-card border border-primary/10
                bg-primary/5 p-4 sm:p-5
                space-y-5
            ">

                <div className="
                    flex flex-wrap items-start
                    justify-between gap-3
                ">

                    <div className="
                        flex items-start gap-3
                        min-w-0 flex-1
                    ">

                        <div className="
                            flex items-center justify-center
                            size-12 shrink-0
                            rounded-control bg-primary/10
                            text-primary
                        ">

                            <Receipt
                                size={25}
                                strokeWidth={1.8}
                            />

                        </div>

                        <div className="min-w-0">

                            <p className="
                                text-xs font-medium text-muted
                            ">
                                Gasto #{gasto.id}
                            </p>

                            <h3 className="
                                mt-1 font-semibold text-text
                                text-base sm:text-lg
                                whitespace-pre-wrap break-words
                            ">
                                {gasto.descripcion}
                            </h3>

                        </div>

                    </div>

                    <EstadoGasto estado={gasto.estado} />

                </div>

                <div>

                    <p className="text-sm text-muted">
                        Monto registrado
                    </p>

                    <div className="
                        flex flex-wrap items-baseline
                        gap-2 mt-1
                    ">

                        <p className="
                            text-3xl sm:text-4xl
                            font-bold tracking-tight
                            text-primary tabular-nums
                            break-all
                        ">
                            {formatMonto(gasto.monto)}
                        </p>

                        <span className="
                            text-xs font-medium text-muted
                        ">
                            COP
                        </span>

                    </div>

                </div>

            </section>


            {/* Información general */}

            <section className="space-y-3">

                <h3 className="
                    text-sm font-semibold text-text
                ">
                    Información del gasto
                </h3>

                <dl className="
                    grid grid-cols-1
                    sm:grid-cols-2 gap-3
                ">

                    <DetalleCampo
                        icon={MapPin}
                        label="Ruta asignada"
                        value={gasto.ruta}
                    />

                    <DetalleCampo
                        icon={Tag}
                        label="Categoría"
                        value={formatCategoria(gasto.categoria)}
                    />

                    <DetalleCampo
                        icon={CalendarDays}
                        label="Fecha de operación"
                        value={formatFecha(gasto.fecha)}
                    />

                    <DetalleCampo
                        icon={UserRound}
                        label="Registrado por"
                        value={gasto.registrado_por}
                    />

                </dl>

            </section>


            {/* Auditoría */}

            <section className="
                rounded-card border border-border
                bg-background p-4 space-y-3
            ">

                <div className="flex items-center gap-2">

                    <ShieldCheck
                        size={20}
                        className="text-primary"
                    />

                    <h3 className="
                        text-sm font-semibold text-text
                    ">
                        Información de auditoría
                    </h3>

                </div>

                <dl>

                    <DetalleCampo
                        icon={Clock}
                        label="Fecha y hora de creación"
                        value={formatFechaHora(gasto.creado_en)}
                    />

                </dl>

            </section>


            {/* Información de anulación */}

            {anulado && (

                <section className="
                    rounded-card border border-red-200
                    bg-red-50 p-4 space-y-4
                ">

                    <div className="flex items-center gap-2">

                        <Ban
                            size={20}
                            className="text-danger"
                        />

                        <h3 className="
                            font-semibold text-sm text-danger
                        ">
                            Información de anulación
                        </h3>

                    </div>

                    <dl className="
                        grid grid-cols-1
                        sm:grid-cols-2 gap-3
                    ">

                        <DetalleCampo
                            icon={UserRound}
                            label="Anulado por"
                            value={
                                gasto.nombre_anulado_por ??
                                gasto.anulado_por
                            }
                        />

                        <DetalleCampo
                            icon={CalendarDays}
                            label="Fecha de anulación"
                            value={formatFechaHora(gasto.anulado_en)}
                        />

                    </dl>

                    <div className="
                        border-t border-red-200 pt-3
                    ">

                        <p className="text-xs text-muted">
                            Motivo de anulación
                        </p>

                        <p className="
                            mt-1 text-sm font-medium
                            text-text whitespace-pre-wrap
                            break-words
                        ">

                            {gasto.motivo_anulacion ??
                                'No disponible'}

                        </p>

                    </div>

                </section>

            )}

        </div>

    )
}
import { PRODUCCION_ACTIVA } from '../../../config/operaciones'

import {
    UserRound,
    MapPin,
    Wallet,
    CircleCheck,
    CalendarDays,
    CircleAlert,
    LoaderCircle,
    Ban,
    ReceiptText
} from 'lucide-react'

import {
    Modal,
    Badge,
    Button,
    DataTable
} from '../../../components/ui'

import {
    CreditoHistorialPagos
} from './CreditoHistorialPagos'

import {
    ErrorState
} from '../../../components/common/ErrorState'

import {
    useCreditoPorId
} from '../hooks/useCreditos'

import {
    formatMonto,
    formatFecha,
    formatTasa,
    formatPeriodicidad,
    formatFechaHora,
    formatTipoCancelacion,
    obtenerConfigEstado,
    obtenerConfigEstadoCuota,
    calcularProgresoCredito
} from '../utils/creditoFormatters'


import { useState, useRef } from 'react'

import { useQueryClient } from '@tanstack/react-query'

import { toast } from 'sonner'

import { useAuth } from '../../../hooks/useAuth'

import {
    CreditoAnulacionForm
} from './CreditoAnulacionForm'

// Campo reutilizable de información
const DetalleCampo = ({
    label,
    value
}) => (

    <div className="min-w-0">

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

)


// Indicador financiero
const Indicador = ({
    label,
    value,
    icon: Icon,
    destacado = false
}) => (

    <div className={`
        min-w-0 rounded-card border
        p-3 sm:p-4
        ${destacado
            ? 'border-primary/20 bg-primary/5'
            : 'border-border bg-surface'
        }
    `}>

        <div className="
            flex items-center gap-2
            text-xs text-muted
        ">

            <Icon
                size={16}
                className="shrink-0"
                aria-hidden="true"
            />

            {label}

        </div>

        <p className={`
            mt-2 text-base sm:text-xl
            font-semibold tabular-nums
            break-words
            ${destacado
                ? 'text-primary'
                : 'text-text'
            }
        `}>

            {formatMonto(value)}

        </p>

    </div>

)


// Columnas del calendario
const COLUMNAS_CUOTAS = [

    {
        key: 'numero_cuota',
        header: 'N.º',

        render: cuota => (

            <span className="font-medium">

                #{cuota.numero_cuota}

            </span>

        )
    },

    {
        key: 'fecha_vencimiento',
        header: 'Vencimiento',

        render: cuota => (

            <span className="whitespace-nowrap">

                {formatFecha(
                    cuota.fecha_vencimiento
                )}

            </span>

        )
    },

    {
        key: 'valor',
        header: 'Valor',

        render: cuota => (

            <span className="
                whitespace-nowrap tabular-nums
                font-medium
            ">

                {formatMonto(cuota.valor)}

            </span>

        )
    },

    {
        key: 'total_pagado',
        header: 'Pagado',

        render: cuota => (

            <span className="
                whitespace-nowrap tabular-nums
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
                whitespace-nowrap tabular-nums
                font-medium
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
    }

]


// Información principal del crédito
const ContenidoCredito = ({
    credito,
    isDemo,
    usuarioId
}) => {

    const [activeTab, setActiveTab] = useState('cuotas')

    const estado = obtenerConfigEstado(credito)

    const progreso =
        calcularProgresoCredito(credito)

    const cancelado =
        credito.estado === 'cancelado'

    const cuotas = Array.isArray(credito.cuotas)
        ? credito.cuotas
        : []


    return (

        <div className="space-y-5">

            {isDemo && (

                <div className="
                    rounded-control
                    border border-warning/20
                    bg-warning/10 p-3
                    text-xs text-warning
                ">

                    Información ficticia de demostración.
                    Los campos no disponibles no se
                    completan con datos reales.

                </div>

            )}


            {/* Cliente y ubicación */}
            <section className="
                rounded-card border border-border
                bg-slate-50 p-4
            ">

                <div className="
                    flex flex-wrap items-start
                    justify-between gap-3
                ">

                    <div className="
                        flex items-start gap-3 min-w-0
                    ">

                        <div className="
                            flex size-11 shrink-0
                            items-center justify-center
                            rounded-full bg-primary/10
                            text-primary
                        ">

                            <UserRound size={22} />

                        </div>

                        <div className="min-w-0">

                            <p className="text-xs text-muted">

                                Cliente

                            </p>

                            <h3 className="
                                font-semibold text-text
                                break-words
                            ">

                                {credito.cliente
                                    ?? 'Sin cliente'}

                            </h3>

                            <p className="
                                text-xs text-muted mt-1
                            ">

                                Documento: {
                                    credito.documento
                                    ?? 'No disponible'
                                }

                            </p>

                        </div>

                    </div>

                    <Badge variant={estado.variant}>

                        {estado.label}

                    </Badge>

                </div>

                <div className="
                    mt-4 flex items-center gap-2
                    text-sm text-muted
                ">

                    <MapPin
                        size={16}
                        className="shrink-0"
                    />

                    <span className="break-words">

                        {credito.ruta ?? 'Sin ruta'}

                        {' · '}

                        {credito.ciudad ?? 'Sin ciudad'}

                    </span>

                </div>

                {credito.ruta_activa === false && (

                    <p className="
                        mt-2 text-xs text-muted
                    ">

                        Ruta inactiva. Consulta histórica.

                    </p>

                )}

            </section>


            {/* Indicadores financieros */}
            <section aria-label="Resumen financiero">

                <div className="
                    grid grid-cols-2
                    lg:grid-cols-4 gap-3
                ">

                    <Indicador
                        label="Capital"
                        value={credito.monto}
                        icon={Wallet}
                    />

                    <Indicador
                        label="Total del crédito"
                        value={credito.total_credito}
                        icon={Wallet}
                    />

                    <Indicador
                        label="Total pagado"
                        value={credito.total_pagado}
                        icon={CircleCheck}
                    />

                    <Indicador
                        label="Saldo pendiente"
                        value={credito.saldo_pendiente}
                        icon={Wallet}
                        destacado
                    />

                </div>

            </section>


            {/* Progreso */}
            {!cancelado && progreso !== null && (

                <section className="
                    rounded-card border border-border
                    p-4
                ">

                    <div className="
                        flex items-center justify-between
                        gap-2
                    ">

                        <h3 className="
                            text-sm font-semibold
                        ">

                            Progreso del crédito

                        </h3>

                        <span className="
                            text-sm font-semibold
                            text-primary
                        ">

                            {progreso} %

                        </span>

                    </div>

                    <div
                        role="progressbar"
                        aria-label="Progreso del crédito"
                        aria-valuenow={progreso}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="
                            mt-3 h-2.5 rounded-full
                            bg-slate-100 overflow-hidden
                        "
                    >

                        <div
                            className="
                                h-full rounded-full
                                bg-primary
                                transition-all
                            "
                            style={{
                                width: `${progreso}%`
                            }}
                        />

                    </div>

                    <div className="
                        mt-2 flex flex-wrap
                        justify-between gap-2
                        text-xs text-muted
                    ">

                        <span>

                            {credito.cuotas_pagadas ?? '—'}

                            {' de '}

                            {credito.num_cuotas ?? '—'}

                            {' cuotas pagadas'}

                        </span>

                        <span>

                            {credito.cuotas_en_mora ?? '—'}

                            {' cuotas en mora'}

                        </span>

                    </div>

                </section>

            )}


            {/* Información administrativa */}
            <section className="
                rounded-card border border-border p-4
            ">

                <h3 className="
                    mb-4 text-sm font-semibold
                ">

                    Información del crédito

                </h3>

                <dl className="
                    grid grid-cols-2
                    sm:grid-cols-3 gap-4
                ">

                    <DetalleCampo
                        label="Tasa de interés"
                        value={formatTasa(
                            credito.tasa_interes
                        )}
                    />

                    <DetalleCampo
                        label="Total de intereses"
                        value={formatMonto(
                            credito.total_intereses
                        )}
                    />

                    <DetalleCampo
                        label="Número de cuotas"
                        value={credito.num_cuotas}
                    />

                    <DetalleCampo
                        label="Periodicidad"
                        value={formatPeriodicidad(
                            credito.periodicidad
                        )}
                    />

                    <DetalleCampo
                        label="Fecha de desembolso"
                        value={formatFecha(
                            credito.fecha_desembolso
                        )}
                    />

                    <DetalleCampo
                        label="Fecha de registro"
                        value={formatFechaHora(
                            credito.creado_en
                        )}
                    />

                </dl>

            </section>


            {/* Información de anulación */}
            {cancelado && (

                <section className="
                    rounded-card border border-border
                    bg-slate-50 p-4
                ">

                    <div className="
                        flex items-center gap-2 mb-3
                    ">

                        <CircleAlert
                            size={18}
                            className="text-muted"
                        />

                        <h3 className="
                            text-sm font-semibold
                        ">

                            Crédito cancelado

                        </h3>

                    </div>

                    <p className="
                        text-xs text-muted mb-4
                    ">

                        Se conserva el historial original.
                        El crédito no tiene saldo exigible.

                    </p>

                    <dl className="
                        grid grid-cols-2 gap-4
                    ">

                        <DetalleCampo
                            label="Tipo de anulación"
                            value={formatTipoCancelacion(
                                credito.tipo_cancelacion
                            )}
                        />

                        <DetalleCampo
                            label="Fecha de anulación"
                            value={formatFechaHora(
                                credito.cancelado_en
                            )}
                        />

                        <DetalleCampo
                            label="Usuario responsable (ID)"
                            value={credito.cancelado_por}
                        />

                        <div className="col-span-2">

                            <DetalleCampo
                                label="Motivo"
                                value={
                                    credito.motivo_cancelacion
                                }
                            />

                        </div>

                    </dl>

                </section>

            )}


            {/* Calendario de cuotas */}
            {/* Cuotas e historial de pagos */}
            <section className="
    min-w-0 rounded-card
    border border-border
">

                {/* Navegación interna */}
                <div
                    role="group"
                    aria-label="Información financiera del crédito"
                    className="
            flex flex-wrap gap-1
            border-b border-border
            px-3 pt-2
        "
                >

                    <button
                        type="button"
                        aria-pressed={activeTab === 'cuotas'}
                        onClick={() => setActiveTab('cuotas')}
                        className={`
                flex flex-1 items-center
                justify-center gap-2
                border-b-2 px-3 py-3
                text-sm font-medium
                transition-colors

                ${activeTab === 'cuotas'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted hover:text-text'
                            }
            `}
                    >

                        <CalendarDays
                            size={18}
                            className="shrink-0"
                        />

                        Plan de cuotas

                    </button>


                    <button
                        type="button"
                        aria-pressed={activeTab === 'pagos'}
                        onClick={() => setActiveTab('pagos')}
                        className={`
                flex flex-1 items-center
                justify-center gap-2
                border-b-2 px-3 py-3
                text-sm font-medium
                transition-colors

                ${activeTab === 'pagos'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted hover:text-text'
                            }
            `}
                    >

                        <ReceiptText
                            size={18}
                            className="shrink-0"
                        />

                        Historial de pagos

                    </button>

                </div>


                {activeTab === 'cuotas' ? (

                    <div className="min-w-0">

                        <div className="
                flex items-center gap-2
                border-b border-border p-4
            ">

                            <h3 className="
                    text-sm font-semibold
                ">
                                Calendario de cuotas
                            </h3>

                            <span className="
                    ml-auto text-xs text-muted
                ">
                                {cuotas.length} registros
                            </span>

                        </div>

                        <div className="
                min-w-0 overflow-x-auto
            ">

                            <DataTable
                                columns={COLUMNAS_CUOTAS}
                                data={cuotas}
                                rowKey="id"
                                density="compact"
                                embedded={true}
                                emptyTitle="No hay cuotas disponibles"
                                emptyDescription="
                        No se encontraron cuotas
                        para este crédito.
                    "
                            />

                        </div>

                    </div>

                ) : (

                    <CreditoHistorialPagos
                        key={`${usuarioId}:${credito.id}`}
                        creditoId={credito.id}
                        usuarioId={usuarioId}
                        isDemo={isDemo}
                    />

                )}

            </section>

        </div>

    )

}


// Modal principal

// Modal principal
export const CreditoDetalleModal = ({
    creditoId,
    usuarioId,
    onClose,
    isDemo = false,
    creditoDemo = null
}) => {

    const { usuario } = useAuth()

    const queryClient = useQueryClient()


    const [mostrarAnulacion, setMostrarAnulacion] =
        useState(false)

    const [isAnulando, setIsAnulando] =
        useState(false)

    const [anulacionConfirmada, setAnulacionConfirmada] =
        useState(false)

    const [requiereConsulta, setRequiereConsulta] =
        useState(false)

    const busyRef = useRef(false)


    const query = useCreditoPorId(
        creditoId,
        {
            enabled: !isDemo,
            usuarioId
        }
    )


    const credito = isDemo
        ? creditoDemo
        : query.data


    const isLoading =
        !isDemo && query.isPending


    const isError =
        !isDemo && query.isError


    const status =
        query.error?.response?.status


    const respuestaValida =
        credito?.id === creditoId &&
        (
            isDemo ||
            Array.isArray(credito.cuotas)
        )


    // Protección temporal de integración QA
    const anulacionQAActiva =
        PRODUCCION_ACTIVA || (import.meta.env.DEV && import.meta.env.VITE_CREDITOS_ANULACION_QA === 'true')


    // Disponibilidad visual de la acción
    const puedeAnular =
        anulacionQAActiva &&
        !isDemo &&
        usuario?.id === usuarioId &&
        usuario?.rol === 'admin' &&
        respuestaValida &&
        !isError &&
        !query.isFetching &&
        !anulacionConfirmada &&
        !requiereConsulta &&
        credito?.ruta_activa === true &&
        credito?.tiene_pagos === false &&
        ['activo', 'mora'].includes(credito?.estado) &&
        ['activo', 'mora'].includes(
            credito?.estado_consulta
        )


    const handleBusyChange = busy => {

        busyRef.current = busy

        setIsAnulando(busy)

    }


    const handleClose = () => {

        if (busyRef.current) return

        onClose()

    }


    const handleAbrirAnulacion = () => {

        if (!puedeAnular || busyRef.current) return

        setMostrarAnulacion(true)

    }


    const handleVolverDetalle = () => {

        if (busyRef.current) return

        setMostrarAnulacion(false)

        // Obtener información actualizada antes de
        // permitir una nueva anulación.
        setRequiereConsulta(true)

    }


    const handleConsultarEstado = async () => {

        if (busyRef.current) return

        setMostrarAnulacion(false)

        setRequiereConsulta(true)

        handleBusyChange(true)


        try {

            const resultado = await query.refetch()

            if (
                resultado.isSuccess &&
                resultado.data?.id === creditoId
            ) {

                setRequiereConsulta(false)

            }

        } finally {

            handleBusyChange(false)

        }

    }


    const handleAnulacionExitosa = async resultado => {

        setAnulacionConfirmada(true)

        setMostrarAnulacion(false)


        toast.success(

            'Crédito anulado correctamente.',

            {

                description:
                    `Se confirmó la anulación del crédito #${resultado.credito.id}.`

            }

        )


        // Actualizar información afectada.
        await Promise.allSettled([

            queryClient.invalidateQueries({

                queryKey: ['creditos']

            }),

            queryClient.invalidateQueries({

                queryKey: ['clientes']

            }),

            queryClient.invalidateQueries({

                queryKey: ['caja']

            })

        ])

    }


    return (

        <Modal
            open={true}
            onClose={handleClose}
            title={`Crédito #${creditoId}`}
            description="Información y seguimiento del crédito."
            size="xl"
            isSubmitting={isAnulando}
        >

            {anulacionConfirmada && (

                <div
                    role="status"
                    className="
                        mb-4 rounded-control
                        border border-success/20
                        bg-success/5 p-3
                        text-sm text-success
                    "
                >

                    El servidor confirmó la anulación
                    del crédito. El historial permanece
                    disponible.

                </div>

            )}


            {isLoading ? (

                <div
                    role="status"
                    className="
                        flex flex-col items-center
                        justify-center gap-3 py-16
                        text-muted
                    "
                >

                    <LoaderCircle
                        size={28}
                        className="
                            animate-spin text-primary
                        "
                    />

                    <p className="text-sm">

                        Consultando información del crédito...

                    </p>

                </div>

            ) : isError ? (

                <ErrorState
                    title="No fue posible cargar el crédito"
                    description={
                        status === 404
                            ? 'El crédito no existe o ya no está disponible para tu usuario.'
                            : status === 403
                                ? 'No tienes permisos para consultar este crédito.'
                                : status === 401
                                    ? 'Tu sesión no está disponible.'
                                    : 'Ocurrió un error al consultar la información.'
                    }
                    onRetry={
                        [401, 403, 404].includes(status)
                            ? undefined
                            : handleConsultarEstado
                    }
                    isRetrying={query.isFetching}
                />

            ) : respuestaValida ? (

                mostrarAnulacion &&
                    usuario?.rol === 'admin' &&
                    usuario?.id === usuarioId ? (

                    <CreditoAnulacionForm
                        credito={credito}
                        usuarioId={usuarioId}
                        onCancel={handleVolverDetalle}
                        onSuccess={handleAnulacionExitosa}
                        onVerificar={handleConsultarEstado}
                        onBusyChange={handleBusyChange}
                    />

                ) : (

                    <ContenidoCredito
                        key={`${usuarioId}:${credito.id}:${isDemo}`}
                        credito={credito}
                        isDemo={isDemo}
                        usuarioId={usuarioId}
                    />

                )

            ) : (

                <ErrorState
                    title="Información no disponible"
                    description="La respuesta del crédito no es válida."
                />

            )}


            {!mostrarAnulacion && (

                <footer className="
                    mt-5 flex flex-wrap
                    items-center justify-between
                    gap-3 border-t border-border pt-4
                ">

                    <div className="
                        flex flex-wrap gap-2
                    ">

                        {puedeAnular && (

                            <Button
                                type="button"
                                variant="ghost"
                                onClick={handleAbrirAnulacion}
                                className="text-danger"
                            >

                                <Ban size={17} />

                                Anular crédito

                            </Button>

                        )}

                        {(requiereConsulta ||
                            (
                                anulacionConfirmada &&
                                credito?.estado !== 'cancelado'
                            )
                        ) && (

                                <Button
                                    type="button"
                                    variant="secondary"
                                    loading={query.isFetching}
                                    disabled={isAnulando}
                                    onClick={handleConsultarEstado}
                                >

                                    Actualizar información

                                </Button>

                            )}

                    </div>

                    <Button
                        variant="secondary"
                        disabled={isAnulando}
                        onClick={handleClose}
                    >

                        Cerrar detalle

                    </Button>

                </footer>

            )}

        </Modal>

    )

}


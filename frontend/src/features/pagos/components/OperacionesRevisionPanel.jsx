import { useState } from 'react'

import {
    ShieldCheck,
    ChevronDown,
    ChevronUp,
    RefreshCw,
    FileClock
} from 'lucide-react'

import {
    Button
} from '../../../components/ui'

import {
    useOperacionesRevision
} from '../hooks/usePagos'

import {
    OperacionDescarteModal
} from './OperacionDescarteModal'

import {
    PAGOS_REGISTRO_QA_MODE
} from '../utils/pagoOperacionUtils'

import {
    formatMonto,
    formatMetodoPago
} from '../utils/pagoFormatters'


const ESTADOS_REVISION = {

    pendiente: {

        label: 'Pendiente',

        className:
            'bg-warning/10 text-warning'

    },

    rechazada: {

        label: 'Rechazada',

        className:
            'bg-danger/10 text-danger'

    }

}


export const OperacionesRevisionPanel = ({
    usuario
}) => {

    const esAdministrador =
        usuario?.rol === 'admin'

    const [expandido, setExpandido] =
        useState(false)

    const [modal, setModal] =
        useState(null)


    const revisionQuery =
        useOperacionesRevision({

            administradorId: usuario?.id,

            enabled:
                esAdministrador && expandido

        })


    const operaciones =
        revisionQuery.data ?? []


    if (!esAdministrador) return null


    const abrirDescarte = operacion => {

        if (!PAGOS_REGISTRO_QA_MODE) return

        if (
            !['pendiente', 'rechazada'].includes(
                operacion.estado
            )
        ) return

        setModal({

            operacion

        })

    }


    const abrirHistorica = () => {

        if (!PAGOS_REGISTRO_QA_MODE) return

        setModal({

            operacion: null

        })

    }


    return (

        <section className="
            rounded-card border border-border
            bg-surface
        ">

            <button

                type="button"

                aria-expanded={expandido}

                aria-controls="operaciones-revision"

                onClick={() =>
                    setExpandido(actual => !actual)
                }

                className="
                    flex w-full items-center
                    gap-3 p-4 text-left
                "

            >

                <div className="
                    rounded-control bg-primary/10
                    p-3 text-primary
                ">

                    <ShieldCheck size={22} />

                </div>


                <div className="flex-1">

                    <h2 className="font-semibold">

                        Revisión administrativa

                    </h2>

                    <p className="text-sm text-muted">

                        Gestiona operaciones de pago sin resolver.

                    </p>

                </div>


                {expandido

                    ? <ChevronUp size={20} />

                    : <ChevronDown size={20} />

                }

            </button>


            {expandido && (

                <div
                    id="operaciones-revision"
                    className="
                        space-y-4 border-t
                        border-border p-4
                    "
                >

                    {!PAGOS_REGISTRO_QA_MODE && (

                        <div className="
                            rounded-control border border-warning/30
                            bg-warning/5 p-3 text-sm text-warning
                        ">

                            Modo de consulta. La resolución
                            administrativa QA está deshabilitada.

                        </div>

                    )}


                    <div className="
                        flex flex-wrap items-center
                        justify-between gap-3
                    ">

                        <p className="text-sm text-muted">

                            Operaciones encontradas: {
                                operaciones.length
                            }

                        </p>

                        <Button
                            variant="secondary"
                            disabled={
                                revisionQuery.isFetching
                            }
                            onClick={() =>
                                revisionQuery.refetch()
                            }
                        >

                            <RefreshCw
                                size={16}
                                className={
                                    revisionQuery.isFetching
                                        ? 'animate-spin'
                                        : ''
                                }
                            />

                            Actualizar

                        </Button>

                    </div>


                    {revisionQuery.isPending ? (

                        <div className="
                            space-y-3 animate-pulse
                        ">

                            {[1, 2].map(item => (

                                <div
                                    key={item}
                                    className="
                                        h-28 rounded-control
                                        bg-slate-100
                                    "
                                />

                            ))}

                        </div>

                    ) : revisionQuery.isError ? (

                        <div
                            role="alert"
                            className="
                                rounded-control border
                                border-danger/30 bg-danger/5
                                p-4 text-sm text-danger
                            "
                        >

                            No fue posible consultar las
                            operaciones administrativas.

                        </div>

                    ) : operaciones.length === 0 ? (

                        <div className="
                            rounded-control border border-dashed
                            border-border p-6 text-center
                        ">

                            <ShieldCheck
                                size={28}
                                className="mx-auto mb-2 text-success"
                            />

                            <p className="font-medium">

                                No hay operaciones por revisar

                            </p>

                            <p className="mt-1 text-sm text-muted">

                                No se encontraron operaciones
                                pendientes o rechazadas.

                            </p>

                        </div>

                    ) : (

                        <div className="space-y-3">

                            {operaciones.map(operacion => {

                                const estado =
                                    ESTADOS_REVISION[
                                        operacion.estado
                                    ]

                                return (

                                    <article

                                        key={operacion.id}

                                        className="
                                            space-y-3 rounded-control
                                            border border-border p-4
                                        "

                                    >

                                        <div className="
                                            flex flex-wrap items-start
                                            justify-between gap-2
                                        ">

                                            <div>

                                                <p className="font-semibold">

                                                    Operación #{operacion.id}

                                                </p>

                                                <p className="text-xs text-muted">

                                                    Usuario #{operacion.usuario_id}
                                                    {' · '}
                                                    Cuota #{operacion.cuota_id}

                                                </p>

                                            </div>


                                            <span className={`
                                                rounded-full px-3 py-1
                                                text-xs font-medium
                                                ${estado?.className ?? 'bg-slate-100'}
                                            `}>

                                                {estado?.label ?? 'Desconocido'}

                                            </span>

                                        </div>


                                        <div className="
                                            grid grid-cols-2
                                            gap-3 text-sm
                                        ">

                                            <div>

                                                <p className="text-xs text-muted">
                                                    Monto original
                                                </p>

                                                <p className="font-medium">

                                                    {formatMonto(operacion.monto)}

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-xs text-muted">
                                                    Saldo esperado
                                                </p>

                                                <p className="font-medium">

                                                    {operacion.saldo_esperado == null

                                                        ? 'No disponible'

                                                        : formatMonto(
                                                            operacion.saldo_esperado
                                                        )
                                                    }

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-xs text-muted">
                                                    Método
                                                </p>

                                                <p>

                                                    {formatMetodoPago(
                                                        operacion.metodo_pago
                                                    )}

                                                </p>

                                            </div>


                                            <div>

                                                <p className="text-xs text-muted">
                                                    Código de rechazo
                                                </p>

                                                <p className="break-all">

                                                    {operacion.codigo_rechazo ?? 'Sin rechazo'}

                                                </p>

                                            </div>

                                        </div>


                                        <p className="break-all text-xs text-muted">

                                            UUID: {operacion.idempotency_key}

                                        </p>


                                        <div className="
                                            flex justify-end
                                            border-t border-border pt-3
                                        ">

                                            <Button

                                                variant="danger"

                                                disabled={
                                                    !PAGOS_REGISTRO_QA_MODE ||
                                                    revisionQuery.isFetching ||
                                                    revisionQuery.isError ||
                                                    !estado
                                                }

                                                onClick={() =>
                                                    abrirDescarte(operacion)
                                                }

                                            >

                                                Resolver descarte

                                            </Button>

                                        </div>

                                    </article>

                                )

                            })}

                        </div>

                    )}


                    {operaciones.length >= 100 && (

                        <p className="text-xs text-muted">

                            Se alcanzó el límite de 100 operaciones
                            de esta consulta.

                        </p>

                    )}


                    <div className="
                        flex flex-wrap items-center
                        gap-3 border-t border-border pt-4
                    ">

                        <FileClock
                            size={22}
                            className="text-primary"
                        />

                        <div className="flex-1">

                            <p className="font-medium">

                                Operación histórica

                            </p>

                            <p className="text-xs text-muted">

                                Resolución manual de registros
                                antiguos sin saldo esperado.

                            </p>

                        </div>


                        <Button

                            variant="secondary"

                            disabled={
                                !PAGOS_REGISTRO_QA_MODE
                            }

                            onClick={abrirHistorica}

                        >

                            Resolver histórica

                        </Button>

                    </div>

                </div>

            )}


            {modal && (

                <OperacionDescarteModal

                    administradorId={usuario.id}

                    operacion={modal.operacion}

                    onClose={() => setModal(null)}

                />

            )}

        </section>

    )

}
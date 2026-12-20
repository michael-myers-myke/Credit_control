import {

    Wallet,

    Route,

    ArrowDownLeft,

    ArrowUpRight,

    Receipt,

    UserRound,

    Clock3,

    RotateCcw,

    ClipboardCheck

} from 'lucide-react'

import {

    Modal,

    Button

} from '../../../components/ui'

import {

    ESTADOS_CIERRE,

    obtenerEstadoCierre

} from '../utils/cierreConfig'

import {

    formatMontoCierre,

    formatFechaCierre,

    formatFechaHoraCierre

} from '../utils/cierreFormatters'

import {
    CierreEstadoBadge
} from './CierreEstadoBadge'


// ==========================================
// MODAL DE DETALLE
// ==========================================

export const CierreDetalleModal = ({

    cierre,

    onClose

}) => {


    if (!cierre) return null


    const estado = obtenerEstadoCierre(cierre)


    const reabierto =
        estado === ESTADOS_CIERRE.REABIERTO


    // ==========================================
    // INDICADORES FINANCIEROS
    // ==========================================

    const indicadores = [

        {

            title: 'Total cobrado',

            value: cierre.total_cobrado,

            icon: ArrowDownLeft,

            iconStyle: 'bg-success/10 text-success'

        },

        {

            title: 'Total prestado',

            value: cierre.total_prestado,

            icon: ArrowUpRight,

            iconStyle: 'bg-info/10 text-info'

        },

        {

            title: 'Total gastos',

            value: cierre.total_gastos,

            icon: Receipt,

            iconStyle: 'bg-danger/10 text-danger'

        }

    ]


    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <Modal

            open

            title="Detalle del cierre"

            description="Consulta la información histórica de la jornada."

            onClose={onClose}

            size="md"

        >

            <div className="space-y-5">


                {/* Información de la ruta */}

                <div className="
                    flex flex-col
                    sm:flex-row
                    sm:items-center
                    justify-between
                    gap-3
                ">

                    <div className="min-w-0">

                        <div className="
                            flex items-center gap-2
                            font-semibold text-text
                        ">

                            <Route

                                size={18}

                                className="
                                    shrink-0 text-primary
                                "

                                aria-hidden="true"

                            />

                            <span className="break-words">

                                {cierre.ruta}

                            </span>

                        </div>


                        <p className="
                            mt-1 text-sm text-muted
                        ">

                            Jornada del{' '}

                            {formatFechaCierre(
                                cierre.fecha
                            )}

                        </p>

                    </div>


                    <div className="self-start sm:self-center">

                        <CierreEstadoBadge
                            estado={estado}
                        />

                    </div>

                </div>


                {/* Saldo final */}

                <div className="
                    flex items-center
                    justify-between gap-4
                    rounded-card
                    border border-primary/20
                    bg-primary/5
                    p-4
                ">

                    <div className="min-w-0">

                        <p className="
                            text-sm text-muted
                        ">

                            Saldo final registrado

                        </p>


                        <p className="
                            mt-1
                            text-2xl
                            font-semibold text-primary
                            tabular-nums
                            break-words
                        ">

                            {formatMontoCierre(
                                cierre.caja_final
                            )}

                        </p>

                    </div>


                    <Wallet

                        size={28}

                        className="
                            shrink-0 text-primary
                        "

                        aria-hidden="true"

                    />

                </div>


                {/* Resumen financiero */}

                <section className="space-y-3">

                    <h3 className="
                        flex items-center gap-2
                        text-sm font-semibold text-text
                    ">

                        <ClipboardCheck

                            size={17}

                            className="text-primary"

                            aria-hidden="true"

                        />

                        Resumen financiero

                    </h3>


                    <dl className="
                        divide-y divide-border
                    ">

                        {indicadores.map(({

                            title,

                            value,

                            icon: Icon,

                            iconStyle

                        }) => (

                            <div

                                key={title}

                                className="
                                    flex items-center
                                    justify-between gap-3
                                    py-3
                                "

                            >

                                <dt className="
                                    flex items-center gap-3
                                    text-sm text-muted
                                ">

                                    <span className={`
                                        size-8 shrink-0
                                        flex items-center
                                        justify-center
                                        rounded-control
                                        ${iconStyle}
                                    `}>

                                        <Icon
                                            size={16}
                                            aria-hidden="true"
                                        />

                                    </span>

                                    {title}

                                </dt>


                                <dd className="
                                    min-w-0
                                    text-right
                                    text-sm font-semibold
                                    text-text
                                    tabular-nums
                                    break-words
                                ">

                                    {formatMontoCierre(value)}

                                </dd>

                            </div>

                        ))}

                    </dl>

                </section>


                {/* Información del registro */}

                <section className="
                    border-t border-border
                    pt-4 space-y-4
                ">

                    <h3 className="
                        text-sm font-semibold text-text
                    ">

                        Información del registro

                    </h3>


                    <dl className="space-y-3">


                        {/* Responsable */}

                        <div className="
                            flex flex-col
                            sm:flex-row
                            sm:items-center
                            justify-between
                            gap-1 sm:gap-3
                        ">

                            <dt className="
                                flex items-center gap-2
                                text-sm text-muted
                            ">

                                <UserRound
                                    size={16}
                                    aria-hidden="true"
                                />

                                Cerrado por

                            </dt>


                            <dd className="
                                text-sm font-medium
                                text-text
                                sm:text-right
                                break-words
                            ">

                                {cierre.cerrado_por}

                            </dd>

                        </div>


                        {/* Fecha de cierre */}

                        <div className="
                            flex flex-col
                            sm:flex-row
                            sm:items-center
                            justify-between
                            gap-1 sm:gap-3
                        ">

                            <dt className="
                                flex items-center gap-2
                                text-sm text-muted
                            ">

                                <Clock3
                                    size={16}
                                    aria-hidden="true"
                                />

                                Fecha de cierre

                            </dt>


                            <dd className="
                                text-sm font-medium
                                text-text
                                sm:text-right
                            ">

                                {formatFechaHoraCierre(
                                    cierre.cerrado_en
                                )}

                            </dd>

                        </div>

                    </dl>

                </section>


                {/* Información de reapertura */}

                {reabierto && (

                    <section className="
                        flex items-start gap-3
                        rounded-control
                        border border-warning/20
                        bg-warning/10
                        p-4
                    ">

                        <RotateCcw

                            size={18}

                            className="
                                shrink-0
                                mt-0.5 text-warning
                            "

                            aria-hidden="true"

                        />


                        <div className="space-y-1">

                            <h3 className="
                                text-sm
                                font-semibold text-warning
                            ">

                                Cierre reabierto

                            </h3>


                            <p className="
                                text-sm text-text
                            ">

                                {formatFechaHoraCierre(
                                    cierre.reabierto_en
                                )}

                            </p>


                            <p className="
                                text-xs text-muted
                                leading-relaxed
                            ">

                                Los valores mostrados corresponden
                                al momento en que se realizó
                                este cierre.

                            </p>

                        </div>

                    </section>

                )}


                {/* Acciones */}

                <div className="
                    flex justify-end
                    pt-4
                    border-t border-border
                ">

                    <Button

                        variant="secondary"

                        onClick={onClose}

                        className="w-full sm:w-auto"

                    >

                        Cerrar

                    </Button>

                </div>

            </div>

        </Modal>

    )

}
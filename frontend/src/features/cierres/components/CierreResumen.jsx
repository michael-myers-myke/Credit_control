import {

    Wallet,

    ArrowDownLeft,

    ArrowUpRight,

    Receipt,

    ClipboardCheck

} from 'lucide-react'

import {
    Card
} from '../../../components/ui'

import {
    CajaStats
} from '../../caja/components/CajaStats'

import {
    CajaDesglose
} from '../../caja/components/CajaDesglose'

import {

    ESTADOS_CIERRE

} from '../utils/cierreConfig'

import {

    formatMontoCierre

} from '../utils/cierreFormatters'


// ==========================================
// RESUMEN DE UN CIERRE REGISTRADO
// ==========================================

const ResumenCerrado = ({
    cierre
}) => {


    const indicadores = [

        {

            title: 'Total cobrado',

            value: cierre.total_cobrado,

            icon: ArrowDownLeft,

            iconStyle: 'bg-success/10 text-success',

            valueStyle: 'text-text'

        },

        {

            title: 'Total prestado',

            value: cierre.total_prestado,

            icon: ArrowUpRight,

            iconStyle: 'bg-info/10 text-info',

            valueStyle: 'text-text'

        },

        {

            title: 'Total gastos',

            value: cierre.total_gastos,

            icon: Receipt,

            iconStyle: 'bg-danger/10 text-danger',

            valueStyle: 'text-text'

        },

        {

            title: 'Saldo final',

            value: cierre.caja_final,

            icon: Wallet,

            iconStyle: 'bg-primary/10 text-primary',

            valueStyle: 'text-primary',

            destacado: true

        }

    ]


    return (

        <Card>

            <section

                aria-labelledby="cierre-resumen-title"

                className="space-y-5"

            >


                {/* Encabezado */}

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

                        <ClipboardCheck
                            size={20}
                            aria-hidden="true"
                        />

                    </span>

                    <div>

                        <h2

                            id="cierre-resumen-title"

                            className="
                                text-base
                                font-semibold text-text
                            "

                        >

                            Resumen del cierre

                        </h2>

                        <p className="
                            text-sm text-muted
                        ">

                            Valores financieros registrados
                            al cerrar la jornada.

                        </p>

                    </div>

                </div>


                {/* Indicadores financieros */}

                <dl className="
                    grid grid-cols-1
                    sm:grid-cols-2
                    xl:grid-cols-4
                    gap-4
                ">

                    {indicadores.map(({

                        title,

                        value,

                        icon: Icon,

                        iconStyle,

                        valueStyle,

                        destacado

                    }) => (

                        <div

                            key={title}

                            className={`
                                min-w-0
                                rounded-control
                                border
                                p-4
                                ${destacado
                                    ? 'border-primary/20 bg-primary/5'
                                    : 'border-border bg-background'
                                }
                            `}

                        >

                            <dt className="
                                flex items-center
                                justify-between gap-3
                                text-sm text-muted
                            ">

                                <span>

                                    {title}

                                </span>

                                <span className={`
                                    size-9
                                    shrink-0
                                    flex items-center justify-center
                                    rounded-control
                                    ${iconStyle}
                                `}>

                                    <Icon
                                        size={18}
                                        aria-hidden="true"
                                    />

                                </span>

                            </dt>


                            <dd className={`
                                mt-3
                                text-xl
                                font-semibold
                                tracking-tight
                                tabular-nums
                                break-words
                                ${valueStyle}
                            `}>

                                {formatMontoCierre(value)}

                            </dd>

                        </div>

                    ))}

                </dl>

            </section>

        </Card>

    )

}


// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export const CierreResumen = ({

    estado,

    cierreVigente,

    caja,

    loading = false

}) => {


    // Consultando información financiera

    if (loading) {

        return (

            <section

                aria-label="Cargando resumen financiero"

                aria-busy="true"

                className="
                    grid grid-cols-1
                    sm:grid-cols-2
                    xl:grid-cols-4
                    gap-4
                "

            >

                {Array.from(
                    { length: 4 },
                    (_, index) => (

                        <Card key={index}>

                            <div className="
                                space-y-4 animate-pulse
                            ">

                                <div className="
                                    h-4 w-24
                                    rounded-control
                                    bg-slate-200
                                " />

                                <div className="
                                    h-7 w-32 max-w-full
                                    rounded-control
                                    bg-slate-200
                                " />

                            </div>

                        </Card>

                    )
                )}

            </section>

        )

    }


    // Jornada cerrada

    if (estado === ESTADOS_CIERRE.CERRADO) {

        if (!cierreVigente) {

            return (

                <Card>

                    <p
                        role="alert"
                        className="text-sm text-danger"
                    >

                        No fue posible obtener la información
                        del cierre vigente.

                    </p>

                </Card>

            )

        }


        return (

            <ResumenCerrado
                cierre={cierreVigente}
            />

        )

    }


    // Jornada abierta o reabierta

    if (

        estado === ESTADOS_CIERRE.ABIERTO ||

        estado === ESTADOS_CIERRE.REABIERTO

    ) {

        if (!caja) {

            return (

                <Card>

                    <p className="text-sm text-muted">

                        El resumen financiero de la jornada
                        no está disponible.

                    </p>

                </Card>

            )

        }


        return (

            <div className="space-y-5">

                <CajaStats

                    caja={caja}

                    loading={false}

                />

                <CajaDesglose

                    caja={caja}

                    loading={false}

                />

            </div>

        )

    }


    // Estado todavía no determinado

    return null

}
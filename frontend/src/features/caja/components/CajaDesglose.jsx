import {
    ArrowDownLeft,
    ArrowUpRight,
    Receipt,
    ArrowLeftRight,
    ChartColumn
} from 'lucide-react'

import { Card } from '../../../components/ui'

import {
    formatMontoCaja
} from '../utils/cajaFormatters'


export const CajaDesglose = ({
    caja,
    loading = false
}) => {

    const dia = caja?.dia


    const indicadores = [

        {
            title: 'Cobrado',

            value: dia?.cobrado,

            icon: ArrowDownLeft,

            iconStyle: 'bg-success/10 text-success'
        },

        {
            title: 'Prestado',

            value: dia?.prestado,

            icon: ArrowUpRight,

            iconStyle: 'bg-info/10 text-info'
        },

        {
            title: 'Gastos',

            value: dia?.gastos,

            icon: Receipt,

            iconStyle: 'bg-danger/10 text-danger'
        },

        {
            title: 'Movimientos netos',

            value: dia?.movimientos,

            icon: ArrowLeftRight,

            iconStyle: 'bg-primary/10 text-primary'
        }

    ]


    return (

        <Card>

            <section
                aria-labelledby="caja-desglose-title"
                aria-busy={loading}
                className="space-y-5"
            >

                {/* Encabezado */}

                <div className="flex items-center gap-3">

                    <span className="
                        size-10
                        shrink-0
                        flex items-center justify-center
                        rounded-control
                        bg-primary/10 text-primary
                    ">

                        <ChartColumn
                            size={20}
                            aria-hidden="true"
                        />

                    </span>

                    <div>

                        <h2
                            id="caja-desglose-title"
                            className="
                                text-base
                                font-semibold text-text
                            "
                        >

                            Desglose del día

                        </h2>

                        <p className="text-sm text-muted">

                            Resumen de las operaciones financieras.

                        </p>

                    </div>

                </div>


                {/* Indicadores */}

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
                        iconStyle
                    }) => (

                        <div
                            key={title}
                            className="
                                flex items-center gap-3
                                min-w-0
                                p-4
                                rounded-control
                                bg-background
                                border border-border
                            "
                        >

                            <div className={`
                                size-10
                                shrink-0
                                flex items-center justify-center
                                rounded-control
                                ${iconStyle}
                            `}>

                                <Icon
                                    size={20}
                                    aria-hidden="true"
                                />

                            </div>

                            <div className="min-w-0">

                                <dt className="
                                    text-sm text-muted
                                ">

                                    {title}

                                </dt>

                                <dd className="mt-1">

                                    {loading ? (

                                        <div
                                            className="
                                                h-6 w-24 max-w-full
                                                rounded-control
                                                bg-slate-200
                                                animate-pulse
                                            "
                                        />

                                    ) : (

                                        <span className="
                                            text-lg
                                            font-semibold
                                            text-text
                                            tabular-nums
                                            break-words
                                        ">

                                            {formatMontoCaja(value)}

                                        </span>

                                    )}

                                </dd>

                            </div>

                        </div>

                    ))}

                </dl>

            </section>

        </Card>

    )

}
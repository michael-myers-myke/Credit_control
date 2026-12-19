import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Minus,
    Landmark
} from 'lucide-react'

import { Card } from '../../../components/ui'

import {
    formatMontoCaja
} from '../utils/cajaFormatters'


export const CajaStats = ({
    caja,
    loading = false
}) => {

    const neto = Number(caja?.dia?.neto)

    const esPositivo = neto > 0

    const esNegativo = neto < 0


    const stats = [

        {
            title: 'Saldo inicial',

            value: caja?.caja_inicial,

            description: 'Saldo acumulado anterior',

            icon: Landmark,

            iconStyle: 'bg-info/10 text-info',

            valueStyle: 'text-text'
        },

        {
            title: 'Neto del día',

            value: caja?.dia?.neto,

            description: 'Resultado de las operaciones del día',

            icon: esPositivo
                ? TrendingUp
                : esNegativo
                    ? TrendingDown
                    : Minus,

            iconStyle: esPositivo
                ? 'bg-success/10 text-success'
                : esNegativo
                    ? 'bg-danger/10 text-danger'
                    : 'bg-slate-100 text-muted',

            valueStyle: esPositivo
                ? 'text-success'
                : esNegativo
                    ? 'text-danger'
                    : 'text-text'
        },

        {
            title: 'Saldo final',

            value: caja?.caja_final,

            description: 'Saldo disponible a la fecha',

            icon: Wallet,

            iconStyle: 'bg-primary/10 text-primary',

            valueStyle: 'text-primary',

            destacado: true
        }

    ]


    return (

        <section
            aria-label="Indicadores financieros de caja"
            aria-busy={loading}
            className="
                grid grid-cols-1
                md:grid-cols-3
                gap-3 sm:gap-4
            "
        >

            {stats.map(({
                title,
                value,
                description,
                icon: Icon,
                iconStyle,
                valueStyle,
                destacado
            }) => (

                <Card
                    key={title}
                    className={`
                        min-w-0
                        ${destacado
                            ? 'ring-1 ring-primary/20'
                            : ''
                        }
                    `}
                >

                    {/* Encabezado */}

                    <div className="
                        flex items-center
                        justify-between gap-3
                    ">

                        <p className="
                            text-sm font-medium text-muted
                        ">

                            {title}

                        </p>

                        <span className={`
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

                        </span>

                    </div>


                    {/* Valor financiero */}

                    {loading ? (

                        <div
                            className="
                                mt-3 h-8 w-32
                                rounded-control
                                bg-slate-200 animate-pulse
                            "
                        />

                    ) : (

                        <p className={`
                            mt-3
                            text-2xl
                            xl:text-3xl
                            font-semibold
                            tracking-tight
                            tabular-nums
                            break-words
                            ${valueStyle}
                        `}>

                            {formatMontoCaja(value)}

                        </p>

                    )}


                    {/* Descripción */}

                    <p className="mt-2 text-xs text-muted">

                        {description}

                    </p>

                </Card>

            ))}

        </section>

    )

}
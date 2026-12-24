import {
    CalendarDays,
    Banknote,
    Wallet,
    Receipt,
    Clock,
    CircleAlert
} from 'lucide-react'

import { formatMonto } from '../utils/pagoFormatters'


export const PagosStats = ({
    resumen,
    isLoading = false
}) => {

    const stats = [

        {
            title: 'Recaudado hoy',
            value: formatMonto(resumen?.recaudado_hoy),
            icon: Wallet,
            color: 'text-primary bg-primary/10'
        },

        {
            title: 'Pagos de hoy',
            value: resumen?.pagos_hoy ?? '—',
            icon: Receipt,
            color: 'text-success bg-success/10'
        },

        {
            title: 'Cuotas de hoy',
            value: resumen?.cuotas_hoy ?? '—',
            icon: CalendarDays,
            color: 'text-success bg-success/10'
        },
        {
            title: 'Por cobrar hoy',
            value: formatMonto(resumen?.por_cobrar_hoy),
            icon: Banknote,
            color: 'text-primary bg-primary/10'
        },
        {
            title: 'Cuotas pendientes',
            value: resumen?.cuotas_pendientes ?? '—',
            icon: Clock,
            color: 'text-info bg-info/10'
        },

        {
            title: 'Cuotas en mora',
            value: resumen?.cuotas_en_mora ?? '—',
            icon: CircleAlert,
            color: 'text-warning bg-warning/10'
        }

    ]


    return (

        <section
            aria-label="Indicadores de pagos"
            aria-busy={isLoading}
            className="
                grid grid-cols-2 md:grid-cols-3 min-[1700px]:grid-cols-6
                gap-3 sm:gap-4
            "
        >

            {stats.map(stat => {

                const Icon = stat.icon

                return (

                    <div
                        key={stat.title}
                        className="
                            min-w-0 rounded-card
                            border border-border
                            bg-surface shadow-card
                            p-3 sm:p-4
                        "
                    >

                        <div className="
                            flex items-center
                            justify-between gap-2
                        ">

                            <div className="min-w-0">

                                <p className="
                                    text-xs sm:text-sm
                                    font-medium text-muted
                                ">
                                    {stat.title}
                                </p>

                                {isLoading ? (

                                    <div className="
                                        mt-2 h-6 w-20
                                        max-w-full
                                        rounded
                                        bg-slate-200
                                        animate-pulse
                                    "/>

                                ) : (

                                    <p className="
                                        mt-1 text-lg
                                        sm:text-xl
                                        font-semibold
                                        tracking-tight
                                        tabular-nums
                                        [overflow-wrap:anywhere]
                                        text-text
                                    ">
                                        {stat.value}
                                    </p>

                                )}

                            </div>

                            <div className={`
                                size-9 sm:size-10
                                rounded-control
                                shrink-0
                                hidden md:flex items-center
                                justify-center
                                ${stat.color}
                            `}>

                                <Icon
                                    size={20}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />

                            </div>

                        </div>

                    </div>

                )

            })}

        </section>

    )

}
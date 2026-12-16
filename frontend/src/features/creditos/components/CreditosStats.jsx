
import {
    Wallet,
    CircleCheck,
    Clock,
    CheckCheck
} from 'lucide-react'

import { obtenerEstadoCredito } from
    '../utils/creditoFormatters'


export const CreditosStats = ({ creditos = [] }) => {

    // 1. Calcular indicadores

    const total = creditos.length

    const activos = creditos.filter(
        credito => obtenerEstadoCredito(credito) === 'activo'
    ).length

    const enMora = creditos.filter(
        credito => obtenerEstadoCredito(credito) === 'mora'
    ).length

    const pagados = creditos.filter(
        credito => obtenerEstadoCredito(credito) === 'pagado'
    ).length


    // 2. Configuración de los indicadores

    const stats = [

        {
            title: 'Total créditos',
            value: total,
            icon: Wallet,
            color: 'text-primary bg-primary/10'
        },

        {
            title: 'Activos',
            value: activos,
            icon: CircleCheck,
            color: 'text-success bg-success/10'
        },

        {
            title: 'En mora',
            value: enMora,
            icon: Clock,
            color: 'text-warning bg-warning/10'
        },

        {
            title: 'Pagados',
            value: pagados,
            icon: CheckCheck,
            color: 'text-info bg-info/10'
        }

    ]


    // 3. Renderizar indicadores

    return (

        <section
            aria-label="Indicadores de créditos"
            className="
                grid grid-cols-2
                xl:grid-cols-4
                gap-3 sm:gap-4
            "
        >

            {stats.map(stat => {

                const Icon = stat.icon

                return (

                    <div
                        key={stat.title}
                        className="
                            min-w-0
                            rounded-card
                            border border-border
                            bg-surface
                            shadow-card
                            p-3 sm:p-4
                        "
                    >

                        <div className="
                            flex items-center
                            justify-between gap-2
                        ">

                            {/* Información del indicador */}

                            <div className="min-w-0">

                                <p className="
                                    text-xs sm:text-sm
                                    font-medium text-muted
                                ">

                                    {stat.title}

                                </p>

                                <p className="
                                    mt-1
                                    text-xl sm:text-2xl
                                    font-semibold
                                    leading-none
                                    tracking-tight
                                    tabular-nums
                                    text-text
                                    break-words
                                ">

                                    {stat.value}

                                </p>

                            </div>


                            {/* Icono del indicador */}

                            <div className={`
                                size-9 sm:size-10
                                rounded-control
                                shrink-0
                                flex items-center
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

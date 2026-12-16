
import {
    CalendarDays,
    Info
} from 'lucide-react'

import {
    formatMonto,
    formatFecha,
    formatTasa,
    formatPeriodicidad
} from '../utils/creditoFormatters'


export const CreditoPreview = ({

    datos

}) => {

    if (!datos) return null


    const stats = [

        {
            label: 'Capital',
            value: formatMonto(datos.monto)
        },

        {
            label: 'Tasa de interés',
            value: formatTasa(datos.tasa_interes)
        },

        {
            label: 'Número de cuotas',
            value: datos.num_cuotas
        },

        {
            label: 'Periodicidad',
            value: formatPeriodicidad(datos.periodicidad)
        }

    ]


    return (

        <div className="space-y-5">

            {/* Información capturada */}

            <section className="space-y-3">

                <h3 className="
                    text-sm font-semibold text-text
                ">

                    Información ingresada

                </h3>

                <div className="grid grid-cols-2 gap-3">

                    {stats.map(stat => (

                        <div

                            key={stat.label}

                            className="
                                min-w-0 rounded-control
                                border border-border
                                bg-background p-3
                            "

                        >

                            <p className="text-xs text-muted">

                                {stat.label}

                            </p>

                            <p className="
                                mt-1 text-base sm:text-lg
                                font-semibold text-text
                                tabular-nums break-words
                            ">

                                {stat.value}

                            </p>

                        </div>

                    ))}

                </div>

                <div className="
                    rounded-control border border-border
                    bg-background p-3
                ">

                    <p className="text-xs text-muted">

                        Fecha de desembolso

                    </p>

                    <p className="
                        mt-1 text-sm font-medium text-text
                    ">

                        {formatFecha(datos.fecha_desembolso)}

                    </p>

                </div>

            </section>


            {/* Resultados pendientes */}

            <section className="
                rounded-card border border-border
                overflow-hidden
            ">

                <div className="
                    flex items-center gap-2
                    p-3 border-b border-border
                ">

                    <CalendarDays

                        size={18}

                        className="text-primary shrink-0"

                        aria-hidden="true"

                    />

                    <h3 className="text-sm font-semibold">

                        Resultados pendientes de verificación

                    </h3>

                </div>


                <div className="
                    divide-y divide-border
                ">

                    {[
                        'Intereses',
                        'Total del crédito',
                        'Calendario de cuotas'
                    ].map(label => (

                        <div

                            key={label}

                            className="
                                flex items-center
                                justify-between gap-3 p-3
                            "

                        >

                            <span className="text-sm text-muted">

                                {label}

                            </span>

                            <span className="
                                text-xs font-medium text-muted
                            ">

                                Pendiente

                            </span>

                        </div>

                    ))}

                </div>

            </section>


            {/* Aviso informativo */}

            <div className="
                flex items-start gap-2.5
                rounded-control
                border border-border
                bg-background p-3
            ">

                <Info

                    size={17}

                    className="
                        text-muted shrink-0 mt-0.5
                    "

                    aria-hidden="true"

                />

                <p className="
                    text-xs text-muted leading-relaxed
                ">

                    Los datos ingresados fueron validados
                    localmente. Los resultados definitivos
                    todavía no han sido verificados y no
                    se ha registrado ninguna operación.

                </p>

            </div>

        </div>

    )

}

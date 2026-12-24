
import {
    CalendarDays,
    Info
} from 'lucide-react'

import { DataTable } from '../../../components/ui'

import {
    formatMonto,
    formatFecha,
    formatTasa,
    formatPeriodicidad
} from '../utils/creditoFormatters'


export const CreditoPreview = ({

    datos,

    preview = null,

    isDemo = false

}) => {

    if (!datos) return null


    // 1. Información ingresada por el usuario

    const datosIngresados = [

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


    // 2. Resultados de la vista previa

    const stats = [

        {
            label: 'Capital',
            value: preview?.monto
        },

        {
            label: 'Intereses',
            value: preview?.intereses
        },

        {
            label: 'Total del crédito',
            value: preview?.total_credito,
            highlighted: true
        },

        {
            label: 'Valor de primera cuota',
            value: preview?.valor_cuota
        }

    ]


    // 3. Proteger el componente frente a datos ausentes

    const cuotas = Array.isArray(preview?.cuotas)

        ? preview.cuotas

        : []


    const ultima = cuotas.at(-1)
    const hayAjuste = !isDemo && cuotas.length > 1 &&
        Number(ultima.valor) > Number(cuotas[0].valor)

    // 4. Columnas del calendario

    const columns = [

        {
            key: 'numero_cuota',

            header: 'Cuota',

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

                    {formatFecha(cuota.fecha_vencimiento)}

                </span>

            )

        },

        {
            key: 'valor',

            header: 'Valor',

            render: cuota => (

                <span className="
                    font-medium tabular-nums
                    whitespace-nowrap
                ">

                    {formatMonto(cuota.valor)}

                </span>

            )

        }

    ]


    return (

        <div className="space-y-5">

            {/* Información ingresada */}

            <section className="space-y-3">

                <h3 className="
                    text-sm font-semibold text-text
                ">

                    Información ingresada

                </h3>


                <div className="grid grid-cols-2 gap-3">

                    {datosIngresados.map(stat => (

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


                {/* Fecha de desembolso */}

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


            {/* Resultados de la vista previa */}

            {preview ? (

                <section className="space-y-3">

                    {/* Advertencia exclusiva de demostración */}

                    {isDemo && (

                        <div className="
                            flex items-start gap-2.5
                            rounded-control
                            border border-warning/20
                            bg-warning/5 p-3
                        ">

                            <Info

                                size={17}

                                className="
                                    text-warning shrink-0 mt-0.5
                                "

                                aria-hidden="true"

                            />

                            <p className="
                                text-xs text-warning leading-relaxed
                            ">

                                Los siguientes resultados son
                                datos ficticios de demostración.
                                No corresponden necesariamente
                                a la información ingresada.

                            </p>

                        </div>

                    )}


                    {/* Encabezado dinámico */}

                    <h3 className="
                        text-sm font-semibold text-text
                    ">

                        {isDemo

                            ? 'Resumen de demostración'

                            : 'Resumen del crédito'

                        }

                    </h3>


                    {/* Tarjetas del resumen */}

                    <div className="grid grid-cols-2 gap-3">

                        {stats.map(stat => (

                            <div

                                key={stat.label}

                                className={`
                                    min-w-0 rounded-control
                                    border border-border p-3

                                    ${stat.highlighted

                                        ? 'bg-primary/5'

                                        : 'bg-background'

                                    }
                                `}

                            >

                                <p className="text-xs text-muted">

                                    {stat.label}

                                </p>

                                <p className={`
                                    mt-1 text-base sm:text-lg
                                    font-semibold tabular-nums
                                    break-words

                                    ${stat.highlighted

                                        ? 'text-primary'

                                        : 'text-text'

                                    }
                                `}>

                                    {formatMonto(stat.value)}

                                </p>

                            </div>

                        ))}

                    </div>


                    {/* Calendario de cuotas */}

                    <section className="
                        rounded-card border border-border
                        overflow-hidden
                    ">

                        {/* Encabezado del calendario */}

                        <div className="
                            flex items-center justify-between
                            gap-2 p-3 border-b border-border
                        ">

                            <div className="
                                flex items-center gap-2
                                min-w-0
                            ">

                                <CalendarDays

                                    size={18}

                                    className="
                                        text-primary shrink-0
                                    "

                                    aria-hidden="true"

                                />

                                <h3 className="
                                    text-sm font-semibold
                                ">

                                    {isDemo

                                        ? 'Calendario de demostración'

                                        : 'Calendario de cuotas'

                                    }

                                </h3>

                            </div>


                            <span className="
                                text-xs text-muted whitespace-nowrap
                            ">

                                {cuotas.length}

                                {' '}

                                {cuotas.length === 1

                                    ? 'cuota'

                                    : 'cuotas'

                                }

                            </span>

                        </div>


                        {hayAjuste && (
                            <p className="border-b border-border bg-primary/5 p-3 text-sm text-text">
                                La última cuota de <strong>{formatMonto(ultima.valor)}</strong>
                                {' '}vence el {formatFecha(ultima.fecha_vencimiento)} e incluye
                                el ajuste de redondeo para completar el total del crédito.
                            </p>
                        )}

                        {/* Tabla de cuotas */}

                        <div className="
                            max-h-64 overflow-y-auto
                        ">

                            <DataTable

                                columns={columns}

                                data={cuotas}

                                rowKey="numero_cuota"

                                density="compact"

                                embedded={true}

                                emptyTitle="No hay cuotas"

                                emptyDescription="
                                    No hay registros disponibles.
                                "

                            />

                        </div>


                        {/* Total del calendario */}

                        <div className="
                            flex items-center justify-between
                            gap-3 p-3 border-t border-border
                            bg-background
                        ">

                            <span className="
                                text-sm font-medium text-muted
                            ">

                                {isDemo

                                    ? 'Total de demostración'

                                    : 'Total del crédito'

                                }

                            </span>

                            <span className="
                                text-sm font-semibold
                                text-primary tabular-nums
                            ">

                                {formatMonto(preview.total_credito)}

                            </span>

                        </div>

                    </section>

                </section>

            ) : (

                /* Estado sin resultados */

                <div className="
                    flex items-start gap-2.5
                    rounded-control border border-border
                    bg-background p-3
                ">

                    <Info

                        size={17}

                        className="text-muted shrink-0"

                        aria-hidden="true"

                    />

                    <p className="
                        text-xs text-muted leading-relaxed
                    ">

                        Los resultados de la vista previa
                        todavía no están disponibles.

                    </p>

                </div>

            )}

        </div>

    )

}

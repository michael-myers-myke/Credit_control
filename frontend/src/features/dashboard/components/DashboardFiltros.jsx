import { useState } from 'react'

import {
    Route,
    CalendarDays,
    ArrowLeftRight,
    ChevronDown,
    Check
} from 'lucide-react'

import {
    hoyDashboard,
    parametrosDashboard
} from '../utils/dashboardFiltros'


// ==========================================
// CONFIGURACIÓN DE PERÍODOS
// ==========================================

const PERIODOS = [

    { value: 'hoy', label: 'Hoy' },

    { value: 'ayer', label: 'Ayer' },

    { value: 'semana', label: 'Esta semana' },

    {
        value: 'semana_anterior',
        label: 'Semana anterior'
    },

    {
        value: 'ultimos_30_dias',
        label: 'Últimos 30 días'
    },

    { value: 'mes', label: 'Este mes' },

    {
        value: 'mes_anterior',
        label: 'Mes anterior'
    },

    {
        value: 'trimestre',
        label: 'Este trimestre'
    },

    {
        value: 'trimestre_anterior',
        label: 'Trimestre anterior'
    },

    { value: 'anio', label: 'Este año' },

    {
        value: 'anio_anterior',
        label: 'Año anterior'
    },

    {
        value: 'personalizado',
        label: 'Personalizado'
    }
]


const COMPARACIONES = [

    {
        value: 'anterior',
        label: 'Período anterior'
    },

    {
        value: 'anio_anterior',
        label: 'Año anterior'
    },

    {
        value: 'ninguna',
        label: 'Sin comparación'
    }
]


// ==========================================
// ESTILOS GENERALES
// ==========================================

const controlClass = `

    w-full
    min-w-0

    h-12

    rounded-xl

    border
    border-border

    bg-slate-50

    text-sm
    font-medium
    text-text

    transition-all
    duration-200

    hover:border-primary/40
    hover:bg-white

    focus:outline-none
    focus:border-primary
    focus:ring-4
    focus:ring-primary/10
    focus:bg-white

    disabled:cursor-not-allowed
    disabled:opacity-60
`


// ==========================================
// SELECTOR REUTILIZABLE
// ==========================================

function Selector({

    titulo,

    icono: Icono,

    opciones,

    valor,

    onChange,

    disabled = false

}) {

    return (

        <label className="block min-w-0 space-y-2">

            <span className="
                block
                text-xs
                font-semibold
                text-muted
            ">

                {titulo}

            </span>


            <div className="relative">

                <Icono
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="
                        absolute
                        left-3.5
                        top-1/2
                        -translate-y-1/2
                        text-primary
                        pointer-events-none
                    "
                />


                <select

                    value={valor}

                    disabled={disabled}

                    onChange={event =>
                        onChange(event.target.value)
                    }

                    className={`
                        ${controlClass}
                        appearance-none
                        pl-11
                        pr-10
                    `}
                >

                    {opciones.map(opcion => (

                        <option
                            key={opcion.value}
                            value={opcion.value}
                        >

                            {opcion.label}

                        </option>
                    ))}

                </select>


                <ChevronDown

                    size={17}

                    aria-hidden="true"

                    className="
                        absolute
                        right-3.5
                        top-1/2
                        -translate-y-1/2
                        text-muted
                        pointer-events-none
                    "
                />

            </div>

        </label>
    )
}


// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export function DashboardFiltros({

    filtros,

    aplicar,

    rutas = [],

    cargandoRutas = false

}) {

    const [borrador, setBorrador] =
        useState(filtros)


    const [error, setError] =
        useState('')


    const personalizado =
        borrador.periodo === 'personalizado'


    const opcionesRutas = [

        {
            value: '',
            label: 'Todas mis rutas'
        },

        ...rutas.map(ruta => ({

            value: String(ruta.id),

            label: ruta.nombre

        }))
    ]


    if (
        borrador.rutaId &&
        !opcionesRutas.some(
            ruta => ruta.value === borrador.rutaId
        )
    ) {

        opcionesRutas.push({

            value: borrador.rutaId,

            label: `Ruta ${borrador.rutaId}`
        })
    }


    // ======================================
    // ACTUALIZAR FILTROS
    // ======================================

    function cambiar(campo, valor) {

        setError('')

        setBorrador(anterior => ({

            ...anterior,

            [campo]: valor
        }))
    }


    // ======================================
    // APLICAR CONSULTA
    // ======================================

    function enviar(evento) {

        evento.preventDefault()


        try {

            parametrosDashboard(borrador)


            setError('')


            aplicar({

                ...borrador
            })

        } catch (error) {

            setError(error.message)
        }
    }


    return (

        <section className="
            rounded-2xl
            border
            border-border
            bg-white
            shadow-card
            p-4
            sm:p-5
        ">

            <form
                onSubmit={enviar}
                className="space-y-5"
            >

                {/* Encabezado móvil */}


                {/* Filtros principales */}

                <div className="
                    grid
                    grid-cols-1
                    sm:grid-cols-2
                    xl:grid-cols-[1.2fr_1fr_1fr_auto]
                    gap-4
                    items-end
                ">

                    <Selector

                        titulo="Ruta"

                        icono={Route}

                        opciones={opcionesRutas}

                        valor={borrador.rutaId}

                        disabled={cargandoRutas}

                        onChange={valor =>
                            cambiar('rutaId', valor)
                        }
                    />


                    <Selector

                        titulo="Período"

                        icono={CalendarDays}

                        opciones={PERIODOS}

                        valor={borrador.periodo}

                        onChange={valor =>
                            cambiar('periodo', valor)
                        }
                    />


                    <Selector

                        titulo="Comparar con"

                        icono={ArrowLeftRight}

                        opciones={COMPARACIONES}

                        valor={borrador.comparar}

                        onChange={valor =>
                            cambiar('comparar', valor)
                        }
                    />


                    <button

                        type="submit"

                        className="
                            flex
                            items-center
                            justify-center
                            gap-2

                            h-12
                            px-6

                            rounded-xl

                            bg-primary
                            text-white

                            text-sm
                            font-semibold

                            shadow-md
                            shadow-primary/15

                            transition-all
                            duration-200

                            hover:bg-primary-hover
                            hover:shadow-lg
                            hover:shadow-primary/20

                            motion-safe:hover:-translate-y-0.5

                            active:scale-[0.98]

                            focus-visible:outline-2
                            focus-visible:outline-offset-2
                            focus-visible:outline-primary
                        "
                    >

                        <Check size={18} />

                        Aplicar filtros

                    </button>

                </div>


                {/* Fechas personalizadas */}

                {personalizado && (

                    <div className="
                        grid
                        grid-cols-1
                        sm:grid-cols-2
                        gap-4

                        border-t
                        border-border
                        pt-4
                    ">

                        <label className="
                            block
                            min-w-0
                            space-y-2
                        ">

                            <span className="
                                block
                                text-xs
                                font-semibold
                                text-muted
                            ">

                                Desde

                            </span>


                            <input

                                type="date"

                                required

                                max={hoyDashboard()}

                                value={borrador.desde || ''}

                                onChange={event =>
                                    cambiar(
                                        'desde',
                                        event.target.value
                                    )
                                }

                                className={`
                                    ${controlClass}
                                    px-4
                                `}
                            />

                        </label>


                        <label className="
                            block
                            min-w-0
                            space-y-2
                        ">

                            <span className="
                                block
                                text-xs
                                font-semibold
                                text-muted
                            ">

                                Hasta

                            </span>


                            <input

                                type="date"

                                required

                                min={borrador.desde || undefined}

                                max={hoyDashboard()}

                                value={borrador.hasta || ''}

                                onChange={event =>
                                    cambiar(
                                        'hasta',
                                        event.target.value
                                    )
                                }

                                className={`
                                    ${controlClass}
                                    px-4
                                `}
                            />

                        </label>

                    </div>
                )}


                {/* Error de validación */}

                {error && (

                    <div

                        role="alert"

                        className="
                            rounded-xl
                            border
                            border-red-200
                            bg-red-50
                            px-4
                            py-3

                            text-sm
                            text-red-700
                        "
                    >

                        {error}

                    </div>
                )}

            </form>

        </section>
    )
}
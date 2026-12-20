import {

    Lock,

    LockOpen,

    RotateCcw,

    UserRound,

    Clock3,

    AlertCircle

} from 'lucide-react'

import {

    ESTADOS_CIERRE,

    CIERRE_ESTADO_CONFIG,

    obtenerEstadoJornada,

    obtenerCierreVigente

} from '../utils/cierreConfig'

import {

    formatFechaHoraCierre

} from '../utils/cierreFormatters'


// ==========================================
// ICONOS SEGÚN EL ESTADO
// ==========================================

const ICONOS_ESTADO = {

    [ESTADOS_CIERRE.ABIERTO]: LockOpen,

    [ESTADOS_CIERRE.CERRADO]: Lock,

    [ESTADOS_CIERRE.REABIERTO]: RotateCcw

}


// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export const CierreEstado = ({

    cierres,

    loading = false,

    disponible = false

}) => {


    // Estado de carga

    if (loading) {

        return (

            <section

                aria-label="Consultando estado de jornada"

                aria-busy="true"

                className="
                    rounded-card
                    border border-border
                    bg-surface
                    shadow-card
                    p-5
                "

            >

                <div className="
                    flex items-center gap-4
                    animate-pulse
                ">

                    <div className="
                        size-12
                        shrink-0
                        rounded-control
                        bg-slate-200
                    " />

                    <div className="
                        flex-1
                        space-y-2
                    ">

                        <div className="
                            h-5 w-40
                            max-w-full
                            rounded-control
                            bg-slate-200
                        " />

                        <div className="
                            h-4 w-72
                            max-w-full
                            rounded-control
                            bg-slate-200
                        " />

                    </div>

                </div>

            </section>

        )

    }


    // Información no disponible

    if (!disponible || !Array.isArray(cierres)) {

        return (

            <section
                role="status"
                className="
                    rounded-card
                    border border-border
                    bg-surface
                    p-5
                "
            >

                <div className="
                    flex items-center gap-3
                    text-muted
                ">

                    <AlertCircle
                        size={20}
                        aria-hidden="true"
                    />

                    <p className="text-sm">

                        El estado de la jornada
                        no está disponible.

                    </p>

                </div>

            </section>

        )

    }


    // Determinar estado actual

    const estado = obtenerEstadoJornada(cierres)

    const cierreVigente =
        obtenerCierreVigente(cierres)

    const config =
        CIERRE_ESTADO_CONFIG[estado]

    const Icon = ICONOS_ESTADO[estado]


    return (

        <section

            aria-label="Estado de la jornada"

            className={`
                rounded-card
                border
                bg-surface
                shadow-card
                p-5
                ${config.border}
            `}

        >

            <div className="
                flex flex-col
                sm:flex-row
                sm:items-center
                justify-between
                gap-4
            ">


                {/* Información del estado */}

                <div className="
                    flex items-start gap-4
                    min-w-0
                ">

                    <span className={`
                        size-12
                        shrink-0
                        flex items-center justify-center
                        rounded-control
                        ${config.background}
                        ${config.color}
                    `}>

                        <Icon
                            size={24}
                            aria-hidden="true"
                        />

                    </span>


                    <div className="min-w-0">

                        <h2 className="
                            text-base
                            font-semibold
                            text-text
                        ">

                            {config.title}

                        </h2>


                        <p className="
                            mt-1
                            text-sm text-muted
                        ">

                            {config.description}

                        </p>


                        {/* Información del cierre vigente */}

                        {cierreVigente && (

                            <div className="
                                flex flex-col
                                sm:flex-row
                                sm:flex-wrap
                                gap-2 sm:gap-5
                                mt-3
                                text-sm text-muted
                            ">

                                <div className="
                                    flex items-center gap-2
                                ">

                                    <UserRound
                                        size={16}
                                        aria-hidden="true"
                                    />

                                    <span className="break-words">

                                        Cerrado por{' '}

                                        <strong className="
                                            font-medium text-text
                                        ">

                                            {cierreVigente.cerrado_por}

                                        </strong>

                                    </span>

                                </div>


                                <div className="
                                    flex items-center gap-2
                                ">

                                    <Clock3
                                        size={16}
                                        aria-hidden="true"
                                    />

                                    <span>

                                        {formatFechaHoraCierre(
                                            cierreVigente.cerrado_en
                                        )}

                                    </span>

                                </div>

                            </div>

                        )}

                    </div>

                </div>


                {/* Etiqueta de estado */}

                <span className={`
                    inline-flex
                    items-center
                    gap-2
                    self-start
                    sm:self-center
                    shrink-0
                    rounded-full
                    px-3 py-1.5
                    text-xs
                    font-semibold
                    ${config.background}
                    ${config.color}
                `}>

                    <span className="
                        size-2
                        rounded-full
                        bg-current
                    " />

                    {config.label}

                </span>

            </div>

        </section>

    )

}
import {

    Lock,

    LockOpen,

    RotateCcw

} from 'lucide-react'

import {

    ESTADOS_CIERRE,

    CIERRE_ESTADO_CONFIG

} from '../utils/cierreConfig'


// ==========================================
// ICONOS DE ESTADO
// ==========================================

const ICONOS = {

    [ESTADOS_CIERRE.ABIERTO]: LockOpen,

    [ESTADOS_CIERRE.CERRADO]: Lock,

    [ESTADOS_CIERRE.REABIERTO]: RotateCcw

}


// ==========================================
// ETIQUETA DE ESTADO
// ==========================================

export const CierreEstadoBadge = ({
    estado
}) => {


    const config =
        CIERRE_ESTADO_CONFIG[estado]

    const Icon = ICONOS[estado]


    if (!config || !Icon) {

        return (

            <span className="
                text-xs text-muted
            ">

                Sin información

            </span>

        )

    }


    return (

        <span

            className={`
                inline-flex
                items-center
                justify-center
                gap-1.5
                px-3 py-1.5
                rounded-full
                text-xs
                font-semibold
                whitespace-nowrap
                ${config.background}
                ${config.color}
            `}

        >

            <Icon
                size={14}
                aria-hidden="true"
            />

            {config.label}

        </span>

    )

}
import {

    Lock,

    AlertTriangle,

    RefreshCw

} from 'lucide-react'

import {
    Button
} from '../../../components/ui'

import {
    formatFechaCierre
} from '../utils/cierreFormatters'


// ==========================================
// ALERTA DE BLOQUEO CONTABLE
// ==========================================

export const BloqueoContableAlert = ({

    bloqueo,

    operacion = 'realizar esta operación',

    fechaOperacion

}) => {


    if (!bloqueo) {
        return null
    }


    // ==========================================
    // ERROR DE CONSULTA
    // ==========================================

    if (bloqueo.isError) {

        return (

            <section

                role="alert"

                className="
                    flex flex-col
                    sm:flex-row
                    sm:items-center
                    justify-between
                    gap-4
                    rounded-card
                    border border-danger/20
                    bg-danger/5
                    p-4
                "

            >

                <div className="
                    flex items-start gap-3
                ">

                    <AlertTriangle

                        size={20}

                        className="
                            shrink-0
                            mt-0.5 text-danger
                        "

                        aria-hidden="true"

                    />


                    <div className="space-y-1">

                        <h3 className="
                            text-sm
                            font-semibold text-danger
                        ">

                            Estado contable no disponible

                        </h3>


                        <p className="
                            text-sm text-muted
                        ">

                            No fue posible verificar el estado
                            de la jornada. Actualiza la información
                            antes de continuar.

                        </p>

                    </div>

                </div>


                <Button

                    variant="secondary"

                    loading={bloqueo.verificando}

                    onClick={() =>
                        bloqueo.refetch()
                    }

                >

                    <RefreshCw
                        size={16}
                        aria-hidden="true"
                    />

                    Reintentar

                </Button>

            </section>

        )

    }


    // ==========================================
    // SIN BLOQUEO
    // ==========================================

    if (

        !bloqueo.bloqueado ||

        !bloqueo.cierreBloqueante

    ) {

        return null

    }


    const fechaCierre =
        bloqueo.cierreBloqueante.fecha


    const esPosterior = Boolean(

        fechaOperacion &&

        fechaCierre > fechaOperacion

    )


    // ==========================================
    // ALERTA DE RESTRICCIÓN
    // ==========================================

    return (

        <section

            role="status"

            className="
                flex items-start gap-3
                rounded-card
                border border-warning/20
                bg-warning/10
                p-4
            "

        >

            <span className="
                size-10 shrink-0
                flex items-center justify-center
                rounded-control
                bg-warning/10
                text-warning
            ">

                <Lock
                    size={20}
                    aria-hidden="true"
                />

            </span>


            <div className="space-y-1">

                <h3 className="
                    text-sm font-semibold
                    text-warning
                ">

                    {esPosterior

                        ? 'Cierre posterior vigente'

                        : 'Jornada cerrada'

                    }

                </h3>


                <p className="
                    text-sm text-text
                    leading-relaxed
                ">

                    Existe un cierre vigente para
                    esta ruta correspondiente al{' '}

                    <strong>

                        {formatFechaCierre(fechaCierre)}

                    </strong>.

                    {' '}No es posible {operacion}
                    {' '}mientras exista esta restricción.

                </p>

            </div>

        </section>

    )

}
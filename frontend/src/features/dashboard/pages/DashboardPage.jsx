import {
    useState
} from 'react'


import {

    RefreshCw,
    CalendarDays,
    Route,
    ArrowRight,
    CircleAlert,
    AlertTriangle,
    LayoutDashboard

} from 'lucide-react'


import {
    useAuth
} from '../../../hooks/useAuth'


import {
    useRutasCaja
} from '../../caja/hooks/useCaja'


import {
    formatFechaCaja
} from '../../caja/utils/cajaFormatters'


import {
    useDashboard
} from '../hooks/useDashboard'


import {
    DashboardFiltros
} from '../components/DashboardFiltros'


import {
    DashboardIndicadores
} from '../components/DashboardIndicadores'


import DashboardEvolucion from '../components/DashboardEvolucion'

import DashboardReconocimientos from '../components/DashboardReconocimientos'

import DashboardClasificacion from '../components/DashboardClasificacion'

import DashboardRendimientoRuta from '../components/DashboardRendimientoRuta'

import DashboardSaludCartera from '../components/DashboardSaludCartera'

import PanelFiltros from '../components/PanelFiltros'


// ==========================================
// FORMATEAR RANGO DE FECHAS
// ==========================================

function formatearRango(periodo) {

    if (!periodo) {
        return ''
    }


    if (periodo.desde === periodo.hasta) {

        return formatFechaCaja(periodo.desde)
    }


    return `${formatFechaCaja(periodo.desde)} – ${formatFechaCaja(periodo.hasta)}`
}


// ==========================================
// SKELETON DE CARGA
// ==========================================

function DashboardSkeleton({ admin }) {

    return (

        <div

            role="status"

            className={`

                grid
                grid-cols-1
                gap-5

                ${admin
                    ? 'xl:grid-cols-[1.15fr_2fr]'
                    : 'md:grid-cols-2'}

                motion-safe:animate-pulse
            `}
        >

            <span className="sr-only">

                Cargando indicadores financieros

            </span>


            <div className="

                rounded-3xl

                bg-indigo-100

                min-h-80

                p-7

                space-y-8
            ">

                <div className="
                    h-12
                    w-12
                    rounded-2xl
                    bg-indigo-200
                " />


                <div className="
                    h-10
                    w-3/4
                    rounded-xl
                    bg-indigo-200
                " />


                <div className="
                    h-5
                    w-1/2
                    rounded-lg
                    bg-indigo-200
                " />


                <div className="
                    h-16
                    w-full
                    rounded-2xl
                    bg-indigo-200
                " />

            </div>


            <div className={`

                grid
                gap-5

                ${admin
                    ? 'sm:grid-cols-2'
                    : 'grid-cols-1'}
            `}>

                {Array.from({

                    length: admin ? 4 : 1

                }).map((_, index) => (

                    <div

                        key={index}

                        className="
                            rounded-2xl
                            border
                            border-border
                            bg-white
                            shadow-card
                            p-6
                            space-y-5
                        "
                    >

                        <div className="
                            flex
                            justify-between
                            items-center
                        ">

                            <div className="
                                h-4
                                w-1/2
                                rounded
                                bg-slate-200
                            " />


                            <div className="
                                h-11
                                w-11
                                rounded-xl
                                bg-slate-200
                            " />

                        </div>


                        <div className="
                            h-8
                            w-3/4
                            rounded-lg
                            bg-slate-200
                        " />


                        <div className="
                            h-4
                            w-1/2
                            rounded
                            bg-slate-100
                        " />

                    </div>
                ))}

            </div>

        </div>
    )
}


// ==========================================
// ENCABEZADO DEL DASHBOARD
// ==========================================

function DashboardHeader({

    usuario,

    admin,

    actualizando,

    actualizar

}) {

    const nombre =
        usuario?.nombre
            ?.trim()
            ?.split(/\s+/)[0] || 'Usuario'


    return (

        <header className="

            flex
            flex-col

            sm:flex-row
            sm:items-center
            sm:justify-between

            gap-4
        ">

            <div className="min-w-0">

                <div className="
                    flex
                    items-center
                    gap-2

                    mb-2
                ">

                    <LayoutDashboard

                        size={16}

                        className="text-primary"
                    />


                    <span className="

                        text-xs

                        font-semibold
                        uppercase
                        tracking-wider

                        text-primary
                    ">

                        Resumen financiero

                    </span>

                </div>


                <h1 className="

                    text-2xl
                    sm:text-3xl
                    lg:text-4xl

                    font-bold
                    tracking-tight

                    text-text
                ">

                    ¡Hola, {nombre}!

                    <span

                        aria-hidden="true"

                        className="ml-2"
                    >

                        👋

                    </span>

                </h1>


                <p className="

                    mt-2

                    text-sm
                    sm:text-base

                    text-muted
                ">

                    {admin

                        ? 'Así está evolucionando tu negocio.'

                        : 'Consulta el progreso de tus recaudos y gastos.'}

                </p>

            </div>


            <button

                type="button"

                disabled={actualizando}

                onClick={actualizar}

                className="

                    inline-flex

                    items-center
                    justify-center
                    gap-2

                    rounded-xl

                    border
                    border-border

                    bg-white

                    px-5
                    h-11

                    text-sm
                    font-semibold
                    text-text

                    shadow-sm

                    transition-all
                    duration-200

                    hover:bg-slate-50
                    hover:border-primary/30
                    hover:text-primary

                    disabled:opacity-60
                    disabled:cursor-not-allowed
                "
            >

                <RefreshCw

                    size={17}

                    className={
                        actualizando
                            ? 'motion-safe:animate-spin'
                            : ''
                    }
                />

                {actualizando
                    ? 'Actualizando...'
                    : 'Actualizar'}

            </button>

        </header>
    )
}


// ==========================================
// INFORMACIÓN DE LA CONSULTA ACTUAL
// ==========================================

function InformacionPeriodo({

    periodos,

    nombreRuta

}) {

    if (!periodos?.actual) {
        return null
    }


    return (

        <div

            aria-live="polite"

            className="
                flex
                flex-wrap

                items-center

                gap-x-5
                gap-y-3

                text-xs
                sm:text-sm
            "
        >

            <div className="

                inline-flex

                items-center
                gap-2

                text-primary

                font-semibold
            ">

                <Route size={16} />

                {nombreRuta}

            </div>


            <div className="

                inline-flex

                items-center
                gap-2

                text-muted
            ">

                <CalendarDays size={16} />

                {formatearRango(periodos.actual)}

            </div>


            {periodos.comparacion && (

                <div className="

                    inline-flex

                    items-center
                    gap-2

                    text-muted
                ">

                    <ArrowRight size={15} />


                    <span>

                        Comparado con{' '}

                        {formatearRango(
                            periodos.comparacion
                        )}

                    </span>

                </div>
            )}

        </div>
    )
}


// ==========================================
// PÁGINA PRINCIPAL
// ==========================================

export const DashboardPage = () => {

    const {

        usuario,

        sessionId

    } = useAuth()


    const autorizado = Boolean(

        sessionId &&

        ['admin', 'cobrador'].includes(
            usuario?.rol
        )
    )


    if (!autorizado) {

        return (

            <div

                role="alert"

                className="
                    rounded-xl
                    border
                    border-red-200
                    bg-red-50
                    p-5
                    text-red-700
                "
            >

                No hay una sesión autorizada.

            </div>
        )
    }


    return (

        <DashboardContenido

            key={`${usuario.id}:${usuario.rol}:${sessionId}`}

            usuario={usuario}

            sessionId={sessionId}
        />
    )
}


// ==========================================
// CONTENIDO DEL DASHBOARD
// ==========================================

function DashboardContenido({

    usuario,

    sessionId

}) {

    const admin =
        usuario.rol === 'admin'


    // ======================================
    // ESTADO INICIAL DE FILTROS
    // ======================================

    const [filtros, setFiltros] = useState({

        periodo: 'mes',

        comparar: 'anterior',

        rutaId: ''
    })


    // ======================================
    // CONSULTA DE RUTAS
    // ======================================

    const consultaRutas = useRutasCaja({

        usuarioId: usuario.id,

        sessionId
    })


    const rutas =
        consultaRutas.data ?? []


    // ======================================
    // CONSULTAS FINANCIERAS
    // ======================================

    const {

        datos,

        errores,

        errorFiltros,

        autorizado,

        actualizando,

        actualizar

    } = useDashboard(filtros)


    const resumen =
        datos.resumen


    const periodos =
        resumen?.periodos


    const erroresSecciones =
        Object.keys(errores)


    const nombreRuta = filtros.rutaId

        ? resumen?.actual?.rutas?.[0]?.nombre ||

        rutas.find(

            ruta =>
                String(ruta.id) === filtros.rutaId

        )?.nombre ||

        'Ruta seleccionada'

        : 'Todas mis rutas'


    // ======================================
    // ACTUALIZACIÓN MANUAL
    // ======================================

    function actualizarDashboard() {

        actualizar()

        consultaRutas.refetch()
    }


    if (!autorizado) {

        return (

            <p role="alert">

                Sesión inválida.

            </p>
        )
    }


    return (

        <div className="

            min-w-0

            space-y-6

            pb-6
        ">

            {/* Encabezado */}

            <DashboardHeader

                usuario={usuario}

                admin={admin}

                actualizando={actualizando}

                actualizar={actualizarDashboard}
            />



            {/* Filtros responsive del dashboard */}

            <PanelFiltros aplicar={setFiltros}>

                {confirmar => (

                    <DashboardFiltros
                        filtros={filtros}
                        aplicar={confirmar}
                        rutas={rutas}
                        cargandoRutas={consultaRutas.isPending}
                    />

                )}

            </PanelFiltros>


            {/* Error al consultar rutas */}

            {consultaRutas.isError && (

                <div

                    role="alert"

                    className="
                        flex
                        items-center
                        gap-3

                        rounded-xl
                        border
                        border-amber-200

                        bg-amber-50

                        p-4

                        text-sm
                        text-amber-800
                    "
                >

                    <AlertTriangle

                        size={20}

                        className="shrink-0"
                    />

                    No se pudo cargar la lista de rutas.
                    Pulsa Actualizar.

                </div>
            )}


            {/* Error de filtros */}

            {errorFiltros && (

                <div

                    role="alert"

                    className="
                        rounded-xl
                        border
                        border-red-200
                        bg-red-50
                        p-4
                        text-sm
                        text-red-700
                    "
                >

                    {errorFiltros}

                </div>
            )}


            {/* Error parcial de consultas */}

            {erroresSecciones.length > 0 && (

                <div

                    role="alert"

                    className="

                        flex
                        items-start
                        gap-3

                        rounded-xl

                        border
                        border-red-200

                        bg-red-50

                        p-4

                        text-sm
                        text-red-700
                    "
                >

                    <CircleAlert

                        size={20}

                        className="shrink-0"
                    />


                    <div>

                        <p className="font-semibold">

                            No pudimos cargar toda la información.

                        </p>


                        <p className="mt-1">

                            Error al consultar{' '}

                            {erroresSecciones.join(', ')}.

                            {' '}Pulsa Actualizar para reintentar.

                        </p>

                    </div>

                </div>
            )}


            {/* Carga inicial */}

            {!resumen &&
                !errores.resumen &&
                !errorFiltros && (

                    <DashboardSkeleton admin={admin} />
                )
            }


            {/* Información financiera */}

            {resumen && (

                <div className="space-y-4">

                    <InformacionPeriodo

                        periodos={periodos}

                        nombreRuta={nombreRuta}
                    />


                    {/* Advertencia de duración */}

                    {resumen.variacion?.distintaDuracion && (

                        <div className="

                            flex
                            items-center
                            gap-2

                            rounded-xl

                            bg-amber-50

                            px-4
                            py-3

                            text-xs
                            text-amber-800
                        ">

                            <CircleAlert

                                size={17}

                                className="shrink-0"
                            />


                            Los períodos comparados tienen
                            diferente cantidad de días.

                        </div>
                    )}


                    {/* Indicadores principales */}

                    {resumen.actual.general ? (

                        <DashboardIndicadores
                            resumen={resumen}
                            cartera={datos.cartera}
                            admin={admin}
                        />

                    ) : (

                        <div className="

                            flex
                            flex-col

                            items-center
                            justify-center

                            gap-4

                            rounded-2xl

                            border
                            border-border

                            bg-white

                            py-14
                            px-6

                            text-center

                            shadow-card
                        ">

                            <div className="

                                flex
                                items-center
                                justify-center

                                size-16

                                rounded-2xl

                                bg-primary/10

                                text-primary
                            ">

                                <Route size={30} />

                            </div>


                            <div>

                                <h2 className="
                                    font-semibold
                                    text-text
                                ">

                                    Sin rutas disponibles

                                </h2>


                                <p className="
                                    mt-2
                                    text-sm
                                    text-muted
                                ">

                                    No hay información disponible
                                    para esta consulta.

                                </p>

                            </div>

                        </div>
                    )}

                </div>
            )}


            {datos.evolucion && !errores.evolucion && (
                <DashboardEvolucion
                    evolucion={datos.evolucion}
                    admin={admin}
                />
            )}


            {/* D10.1 - Reconocimientos financieros */}

            {admin &&
                datos.rendimiento &&
                !errores.rendimiento && (
                    <DashboardReconocimientos
                        rendimiento={datos.rendimiento}
                        admin={admin}
                        rutaId={filtros.rutaId}
                    />
                )}

            {/* D10.2 - Clasificación de rutas */}

            {admin &&
                datos.rendimiento &&
                !errores.rendimiento && (
                    <DashboardClasificacion
                        rendimiento={datos.rendimiento}
                        admin={admin}
                        rutaId={filtros.rutaId}
                    />
                )}

            {/* D10.4 - Rendimiento individual */}

            {admin &&
                datos.rendimiento &&
                !errores.rendimiento && (
                    <DashboardRendimientoRuta
                        rendimiento={datos.rendimiento}
                        admin={admin}
                        rutaId={filtros.rutaId}
                    />
                )}


            {/* D11 - Salud de cartera */}

            {datos.cartera && !errores.cartera && (
                <DashboardSaludCartera
                    cartera={datos.cartera}
                    admin={admin}
                />
            )}

        </div>
    )
}
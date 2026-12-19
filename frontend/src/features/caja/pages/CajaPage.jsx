import {
    useRef,
    useState
} from 'react'

import { toast } from 'sonner'

import {
    RefreshCw,
    Plus,
    Info
} from 'lucide-react'

import {
    Button,
    Card
} from '../../../components/ui'

import {
    PageHeader
} from '../../../components/common/PageHeader'

import {
    ErrorState
} from '../../../components/common/ErrorState'

import {
    useAuth
} from '../../../hooks/useAuth'

import {
    useCaja,
    useRutasCaja,
    useMovimientosCaja
} from '../hooks/useCaja'

import {
    CajaFilters
} from '../components/CajaFilters'

import {
    CajaStats
} from '../components/CajaStats'

import {
    CajaDesglose
} from '../components/CajaDesglose'

import {
    CajaMovimientosTable
} from '../components/CajaMovimientosTable'

import {
    CajaMovimientoModal
} from '../components/CajaMovimientoModal'

import {
    aCentavosCaja
} from '../utils/cajaDinero'

import {
    obtenerFechaColombia
} from '../utils/cajaConfig'

import {
    esFechaCajaValida
} from '../utils/cajaValidations'


// Página principal del módulo

export const CajaPage = () => {

    const {
        usuario,
        sessionId
    } = useAuth()


    const autorizado =
        Number.isInteger(usuario?.id) &&
        usuario.id > 0 &&
        Boolean(sessionId) &&
        ['admin', 'cobrador'].includes(usuario?.rol)


    if (!autorizado) {

        return (

            <ErrorState
                title="Acceso no autorizado"
                description="No tienes permisos para consultar la caja."
            />

        )

    }


    return (

        <CajaContent
            key={`${usuario.id}:${usuario.rol}:${sessionId}`}
            usuario={usuario}
            sessionId={sessionId}
        />

    )

}


// Contenido del módulo

const CajaContent = ({
    usuario,
    sessionId
}) => {


    // ==========================================
    // ESTADOS
    // ==========================================

    const [rutaSeleccionada, setRutaSeleccionada] =
        useState(null)

    const [fecha, setFecha] =
        useState(obtenerFechaColombia)

    const [movimientoModal, setMovimientoModal] =
        useState(null)


    const [verificandoCaja, setVerificandoCaja] =
        useState(false)

    const verificandoRef = useRef(false)


    // ==========================================
    // INFORMACIÓN DE SESIÓN
    // ==========================================

    const opcionesSesion = {

        usuarioId: usuario.id,
        sessionId

    }

    const esAdmin = usuario.rol === 'admin'


    // ==========================================
    // CONSULTA DE RUTAS
    // ==========================================

    const consultaRutas = useRutasCaja({
        ...opcionesSesion
    })


    const rutas = consultaRutas.isSuccess
        ? consultaRutas.data
        : []


    // Selección automática de la primera ruta

    const rutaActual = rutaSeleccionada === null
        ? rutas[0]
        : rutas.find(
            ruta => Number(ruta.id) === rutaSeleccionada
        )


    const rutaId = rutaActual
        ? Number(rutaActual.id)
        : null


    // ==========================================
    // VALIDACIÓN DE FILTROS
    // ==========================================

    const hoy = obtenerFechaColombia()


    const fechaValida = Boolean(

        esFechaCajaValida(fecha) &&

        fecha <= hoy

    )


    const filtrosValidos = Boolean(

        consultaRutas.isSuccess &&
        Number.isInteger(rutaId) &&
        rutaId > 0 &&
        fechaValida

    )


    // ==========================================
    // CONSULTAS FINANCIERAS
    // ==========================================

    const opcionesConsulta = {

        ...opcionesSesion,

        rutaId,

        fecha,

        enabled: filtrosValidos

    }


    const consultaCaja = useCaja(
        opcionesConsulta
    )


    const consultaMovimientos = useMovimientosCaja(
        opcionesConsulta
    )


    // ==========================================
    // DATOS
    // ==========================================

    const caja = consultaCaja.isSuccess
        ? consultaCaja.data
        : null


    const movimientos = consultaMovimientos.isSuccess
        ? consultaMovimientos.data
        : []


    // ==========================================
    // ESTADOS DE CARGA
    // ==========================================

    const actualizando =

        consultaRutas.isFetching ||
        consultaCaja.isFetching ||
        consultaMovimientos.isFetching




    // ==========================================
    // PERMISOS DE REGISTRO
    // ==========================================

    const esFechaActual = fecha === hoy


    const saldoDisponible =

        aCentavosCaja(caja?.caja_final) !== null


    const puedeRegistrarMovimiento = Boolean(

        esAdmin &&

        filtrosValidos &&

        esFechaActual &&

        consultaCaja.isSuccess &&

        consultaMovimientos.isSuccess &&

        saldoDisponible &&

        !actualizando &&

        !verificandoCaja &&

        !movimientoModal

    )



    // ==========================================
    // ACTUALIZACIÓN MANUAL
    // ==========================================

    const actualizarCaja = async () => {

        if (actualizando) return

        if (!filtrosValidos) {

            await consultaRutas.refetch()

            return

        }

        await Promise.all([

            consultaRutas.refetch(),

            consultaCaja.refetch(),

            consultaMovimientos.refetch()

        ])

    }



    // ==========================================
    // CONTROL DEL MODAL DE MOVIMIENTOS
    // ==========================================

    const abrirMovimiento = async () => {

        if (

            !puedeRegistrarMovimiento ||

            verificandoRef.current

        ) {
            return
        }


        if (fecha !== obtenerFechaColombia()) {

            toast.error(
                'Selecciona la fecha actual para registrar movimientos.'
            )

            return

        }


        if (!navigator.onLine) {

            toast.error(
                'Verifica tu conexión antes de registrar un movimiento.'
            )

            return

        }


        verificandoRef.current = true

        setVerificandoCaja(true)


        try {

            const [

                resultadoCaja,

                resultadoMovimientos

            ] = await Promise.all([

                consultaCaja.refetch({
                    throwOnError: true
                }),

                consultaMovimientos.refetch({
                    throwOnError: true
                })

            ])


            if (

                !resultadoCaja.isSuccess ||

                !resultadoMovimientos.isSuccess ||

                resultadoCaja.fetchStatus !== 'idle' ||

                resultadoMovimientos.fetchStatus !== 'idle'

            ) {

                throw new Error(
                    'No se pudo verificar la información de caja.'
                )

            }


            const cajaActualizada = resultadoCaja.data


            if (

                !cajaActualizada ||

                Number(cajaActualizada.ruta?.id) !== rutaId ||

                cajaActualizada.fecha !== fecha ||

                fecha !== obtenerFechaColombia() ||

                aCentavosCaja(
                    cajaActualizada.caja_final
                ) === null

            ) {

                throw new Error(
                    'La información de caja no es válida.'
                )

            }


            setMovimientoModal({

                rutaId,

                fecha,

                ruta: cajaActualizada.ruta,

                saldo: cajaActualizada.caja_final

            })

        } catch {

            toast.error(
                'No fue posible verificar el saldo actualizado. Intenta nuevamente.'
            )

        } finally {

            verificandoRef.current = false

            setVerificandoCaja(false)

        }

    }


    const cerrarMovimiento = () => {

        setMovimientoModal(null)

    }


    // ==========================================
    // INTERFAZ
    // ==========================================

    return (

        <div className="space-y-5">


            {/* Encabezado */}

            {/* Encabezado */}

            <PageHeader

                title="Gestión de caja"

                description="Consulta los saldos y movimientos financieros de tus rutas."

                actions={

                    <div className="
            flex flex-wrap gap-2
        ">

                        {/* Actualizar */}

                        <Button

                            variant="secondary"

                            onClick={actualizarCaja}

                            loading={actualizando}

                            disabled={Boolean(movimientoModal)}

                        >

                            {!actualizando && (

                                <RefreshCw
                                    size={18}
                                    aria-hidden="true"
                                />

                            )}

                            Actualizar

                        </Button>


                        {/* Nuevo movimiento */}

                        {esAdmin && (

                            <Button

                                onClick={abrirMovimiento}

                                disabled={!puedeRegistrarMovimiento}

                                loading={verificandoCaja}

                            >

                                {!verificandoCaja && (

                                    <Plus
                                        size={18}
                                        aria-hidden="true"
                                    />

                                )}

                                {verificandoCaja
                                    ? 'Verificando caja...'
                                    : 'Nuevo movimiento'
                                }

                            </Button>

                        )}

                    </div>

                }

            />


            {/* Error al consultar rutas */}

            {consultaRutas.isError && (

                <ErrorState

                    title="Error al consultar las rutas"

                    description="No fue posible obtener las rutas disponibles."

                    onRetry={() =>
                        consultaRutas.refetch()
                    }

                    isRetrying={
                        consultaRutas.isFetching
                    }

                />

            )}


            {/* Filtros */}

            {!consultaRutas.isError && (

                <CajaFilters

                    rutas={rutas}

                    rutaId={rutaId}

                    fecha={fecha}

                    onRutaChange={setRutaSeleccionada}

                    onFechaChange={setFecha}

                    loading={
                        consultaRutas.isPending ||
                        verificandoCaja ||
                        Boolean(movimientoModal)
                    }

                />

            )}


            {/* Consulta histórica */}

            {esAdmin &&
                filtrosValidos &&
                !esFechaActual && (

                    <div
                        role="status"
                        className="
                flex items-start gap-3
                rounded-card
                border border-info/20
                bg-info/5
                px-4 py-3
            "
                    >

                        <Info

                            size={20}

                            className="
                    shrink-0
                    mt-0.5
                    text-info
                "

                            aria-hidden="true"

                        />

                        <div>

                            <p className="
                    text-sm
                    font-medium
                    text-info
                ">

                                Consulta histórica

                            </p>

                            <p className="
                    mt-1
                    text-sm text-muted
                ">

                                Estás consultando una fecha anterior.
                                Para registrar movimientos, selecciona
                                la fecha de hoy.

                            </p>

                        </div>

                    </div>

                )}



            {/* Sin rutas disponibles */}

            {consultaRutas.isSuccess &&
                rutas.length === 0 && (

                    <Card>

                        <div className="
                            text-center py-10
                        ">

                            <h3 className="
                                text-base
                                font-semibold text-text
                            ">

                                Sin rutas disponibles

                            </h3>

                            <p className="
                                mt-2 text-sm text-muted
                            ">

                                No tienes rutas disponibles
                                para consultar la caja.

                            </p>

                        </div>

                    </Card>

                )}


            {/* Ruta seleccionada no disponible */}

            {consultaRutas.isSuccess &&
                rutas.length > 0 &&
                !rutaActual && (

                    <Card>

                        <p
                            role="alert"
                            className="text-sm text-warning"
                        >

                            La ruta seleccionada ya no está
                            disponible. Selecciona otra ruta.

                        </p>

                    </Card>

                )}


            {/* Validación de fecha */}

            {consultaRutas.isSuccess &&
                rutaActual &&
                !fechaValida && (

                    <Card>

                        <p
                            role="alert"
                            className="text-sm text-warning"
                        >

                            Selecciona una fecha válida.
                            No se permiten fechas futuras.

                        </p>

                    </Card>

                )}


            {/* Información financiera */}

            {filtrosValidos && (

                <>

                    {/* Error del resumen financiero */}

                    {consultaCaja.isError ? (

                        <ErrorState

                            title="Error al consultar la caja"

                            description={
                                consultaCaja.error
                                    ?.response
                                    ?.data
                                    ?.message ||
                                'No fue posible obtener el resumen financiero.'
                            }

                            onRetry={() =>
                                consultaCaja.refetch()
                            }

                            isRetrying={
                                consultaCaja.isFetching
                            }

                        />

                    ) : (

                        <>

                            {/* Indicadores principales */}

                            <CajaStats

                                caja={caja}

                                loading={
                                    consultaCaja.isPending
                                }

                            />


                            {/* Desglose diario */}

                            <CajaDesglose

                                caja={caja}

                                loading={
                                    consultaCaja.isPending
                                }

                            />

                        </>

                    )}


                    {/* Historial de movimientos */}

                    {consultaMovimientos.isError ? (

                        <ErrorState

                            title="Error al consultar los movimientos"

                            description={
                                consultaMovimientos.error
                                    ?.response
                                    ?.data
                                    ?.message ||
                                'No fue posible obtener los movimientos de caja.'
                            }

                            onRetry={() =>
                                consultaMovimientos.refetch()
                            }

                            isRetrying={
                                consultaMovimientos.isFetching
                            }

                        />

                    ) : (

                        <CajaMovimientosTable

                            key={`${rutaId}-${fecha}`}

                            movimientos={movimientos}

                            loading={
                                consultaMovimientos.isPending
                            }

                        />

                    )}

                </>

            )}


            {/* Modal de registro de movimientos */}

            {/* Modal de registro de movimientos */}

            {esAdmin && movimientoModal && (

                <CajaMovimientoModal

                    key={`${movimientoModal.rutaId}-${movimientoModal.fecha}`}

                    ruta={movimientoModal.ruta}

                    saldo={
                        consultaCaja.isSuccess &&
                            rutaId === movimientoModal.rutaId &&
                            fecha === movimientoModal.fecha

                            ? caja.caja_final

                            : movimientoModal.saldo
                    }

                    fecha={movimientoModal.fecha}

                    usuarioId={usuario.id}

                    sessionId={sessionId}

                    registroHabilitado={Boolean(

                        filtrosValidos &&

                        esFechaActual &&

                        consultaCaja.isSuccess &&

                        consultaMovimientos.isSuccess &&

                        saldoDisponible &&

                        !actualizando &&

                        rutaId === movimientoModal.rutaId &&

                        fecha === movimientoModal.fecha

                    )}

                    onClose={cerrarMovimiento}

                />

            )}



        </div>

    )

}
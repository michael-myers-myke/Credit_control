import {
    RefreshCw,
    ReceiptText
} from 'lucide-react'

import {
    Button
} from '../../../components/ui'

import {
    ErrorState
} from '../../../components/common/ErrorState'

import {
    usePagosPorCredito
} from '../../pagos/hooks/usePagos'

import {
    HistorialPagosTable
} from '../../pagos/components/HistorialPagosTable'

import {
    useAuth
} from '../../../hooks/useAuth'


export const CreditoHistorialPagos = ({
    creditoId,
    usuarioId,
    isDemo = false
}) => {

    const { usuario } = useAuth()

    const autorizado =

        Number.isInteger(usuarioId) &&

        usuarioId > 0 &&

        usuario?.id === usuarioId &&

        ['admin', 'cobrador'].includes(
            usuario?.rol
        )

    const idValido =

        Number.isInteger(creditoId) &&

        creditoId > 0 &&

        creditoId <= 2147483647


    const query = usePagosPorCredito(

        creditoId,

        {
            enabled:
                !isDemo &&
                autorizado &&
                idValido
        }

    )


    const status =
        query.error?.response?.status


    const respuestaValida =

        Array.isArray(query.data) &&

        query.data.every(pago => (

            Number.isInteger(pago?.id) &&

            pago.id > 0 &&

            pago.credito_id === creditoId

        ))


    const pagos = respuestaValida
        ? query.data
        : []


    const handleActualizar = () => {

        if (
            isDemo ||
            !autorizado ||
            !idValido ||
            query.isFetching
        ) return

        query.refetch()

    }


    if (isDemo) {

        return (

            <div className="
                flex flex-col items-center
                justify-center gap-3
                px-4 py-10 text-center
            ">

                <ReceiptText
                    size={30}
                    className="text-muted"
                />

                <p className="font-medium">
                    Historial no disponible en demostración
                </p>

                <p className="text-sm text-muted">
                    La información de demostración
                    no realiza consultas de pagos reales.
                </p>

            </div>

        )

    }


    if (!autorizado || !idValido) {

        return (

            <ErrorState
                title="Historial no disponible"
                description="
                    No tienes acceso a esta consulta
                    o el crédito no es válido.
                "
            />

        )

    }


    return (

        <div className="min-w-0">

            <div className="
                flex flex-wrap items-center
                justify-between gap-3
                border-b border-border p-4
            ">

                <div className="space-y-1">

                    <h3 className="
                        text-sm font-semibold
                    ">
                        Historial de pagos
                    </h3>

                    <p className="text-xs text-muted">

                        {query.isPending
                            ? 'Consultando movimientos...'
                            : query.isError
                                ? 'Consulta no disponible'
                                : !respuestaValida
                                    ? 'Respuesta no válida'
                                    : `${pagos.length} registros`
                        }

                    </p>

                </div>

                <Button
                    type="button"
                    variant="secondary"
                    onClick={handleActualizar}
                    disabled={
                        query.isFetching ||
                        [401, 403, 404].includes(status)
                    }
                    loading={query.isFetching}
                >

                    <RefreshCw size={16} />

                    Actualizar

                </Button>

            </div>


            {query.isError ? (

                <ErrorState
                    title="No fue posible cargar los pagos"
                    description={
                        status === 404
                            ? 'El crédito no existe o ya no está disponible para tu usuario.'
                            : status === 403
                                ? 'No tienes permisos para consultar estos pagos.'
                                : status === 401
                                    ? 'Tu sesión no está disponible.'
                                    : 'Ocurrió un error al consultar el historial.'
                    }
                    onRetry={
                        [401, 403, 404].includes(status)
                            ? undefined
                            : handleActualizar
                    }
                    isRetrying={query.isFetching}
                />

            ) : query.isPaused ? (

                <div
                    role="status"
                    className="
                        p-6 text-center
                        text-sm text-muted
                    "
                >
                    No hay conexión disponible.
                    La consulta se reanudará
                    cuando se restablezca la conexión.
                </div>

            ) : !query.isPending && !respuestaValida ? (

                <ErrorState
                    title="Respuesta no válida"
                    description="
                        Los pagos recibidos no corresponden
                        al crédito seleccionado o tienen
                        una estructura incorrecta.
                    "
                    onRetry={handleActualizar}
                    isRetrying={query.isFetching}
                />

            ) : (

                <div className="
                    min-w-0 overflow-x-auto
                ">

                    <HistorialPagosTable
                        pagos={pagos}
                        isLoading={query.isPending}
                        modoDetalle={true}
                    />

                </div>

            )}

        </div>

    )

}
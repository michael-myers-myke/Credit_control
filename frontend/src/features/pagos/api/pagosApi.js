import { axiosClient } from '../../../api/axiosClient'


// Obtener historial general
export const obtenerPagos = async ({ signal } = {}) => {

    const response = await axiosClient.get(
        '/pagos',
        { signal }
    )

    return response.data

}


// Obtener cuotas pendientes
export const obtenerCuotasPendientes = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/cuotas-pendientes',
        { signal }
    )

    return response.data

}


// Obtener indicadores
export const obtenerResumenPagos = async ({
    signal
} = {}) => {

    const response = await axiosClient.get(
        '/pagos/resumen',
        { signal }
    )

    return response.data

}


// Obtener historial por crédito
export const obtenerPagosPorCredito = async ({
    creditoId,
    signal
}) => {

    const response = await axiosClient.get(
        `/pagos/credito/${creditoId}`,
        { signal }
    )

    return response.data

}

import { axiosClient } from '../../../api/axiosClient'


// Obtener todos los créditos disponibles
export const obtenerCreditos = async ({ signal } = {}) => {

    const response = await axiosClient.get(
        '/creditos',
        { signal }
    )

    return response.data

}


// Obtener un crédito por ID
export const obtenerCreditoPorId = async ({ id, signal }) => {

    const response = await axiosClient.get(
        `/creditos/${id}`,
        { signal }
    )

    return response.data

}

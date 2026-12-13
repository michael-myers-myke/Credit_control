
import { axiosClient } from '../../../api/axiosClient'


// Obtener todas las ciudades
export const obtenerCiudades = async ({ signal } = {}) => {

    const response = await axiosClient.get('/ciudades', {
        signal
    })

    return response.data

}


// Obtener una ciudad por ID
export const obtenerCiudadPorId = async ({ id, signal }) => {

    const response = await axiosClient.get(
        `/ciudades/${id}`,
        { signal }
    )

    return response.data

}


// Crear una ciudad
export const crearCiudad = async (datos) => {

    const response = await axiosClient.post(
        '/ciudades',
        datos
    )

    return response.data

}


// Actualizar una ciudad
export const actualizarCiudad = async ({ id, datos }) => {

    const response = await axiosClient.put(
        `/ciudades/${id}`,
        datos
    )

    return response.data

}

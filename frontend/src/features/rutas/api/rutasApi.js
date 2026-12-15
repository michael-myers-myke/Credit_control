
import { axiosClient } from '../../../api/axiosClient'


// Obtener todas las rutas
export const obtenerRutas = async ({ signal } = {}) => {

    const response = await axiosClient.get('/rutas', {
        signal
    })

    return response.data

}


// Obtener una ruta por ID
export const obtenerRutaPorId = async ({ id, signal }) => {

    const response = await axiosClient.get(
        `/rutas/${id}`,
        { signal }
    )

    return response.data

}


// Crear una ruta
export const crearRuta = async (datos) => {

    const response = await axiosClient.post(
        '/rutas',
        datos
    )

    return response.data

}


// Actualizar una ruta
export const actualizarRuta = async ({ id, datos }) => {

    const response = await axiosClient.put(
        `/rutas/${id}`,
        datos
    )

    return response.data

}


// Cambiar el estado de una ruta
export const cambiarEstadoRuta = async ({ id, activa }) => {

    const response = await axiosClient.patch(
        `/rutas/${id}/estado`,
        { activa }
    )

    return response.data

}

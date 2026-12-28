
import { axiosClient } from '../../../api/axiosClient'


// Obtener todos los clientes disponibles
export const obtenerClientes = async ({ signal } = {}) => {

    const response = await axiosClient.get(
        '/clientes',
        { signal }
    )

    return response.data

}


// Obtener un cliente por ID
export const obtenerClientePorId = async ({ id, signal }) => {

    const response = await axiosClient.get(
        `/clientes/${id}`,
        { signal }
    )

    return response.data

}


// Crear un cliente
export const crearCliente = async (datos) => {

    const response = await axiosClient.post(
        '/clientes',
        datos
    )

    return response.data

}


// Actualizar un cliente
export const actualizarCliente = async ({ id, datos }) => {

    const response = await axiosClient.put(
        `/clientes/${id}`,
        datos
    )

    return response.data

}

export const cambiarEstadoCliente = async ({ id, documento, activo }) => {
    const response = await axiosClient.patch(`/clientes/${id}/estado`, {
        documento,
        activo
    })
    return response.data
}

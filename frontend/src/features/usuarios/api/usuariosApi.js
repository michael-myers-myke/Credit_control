import { axiosClient } from "../../../api/axiosClient";


export const obtenerUsuarios = async ({ signal } = {}) => {

    const response = await axiosClient.get('/users', {
        signal
    })

    return response.data
}


export const crearUsuario = async (datos) => {

    const response = await axiosClient.post(
        '/users',
        datos
    )

    return response.data;
}

export const actualizarUsuario = async ({id, datos}) => {

    const response = await axiosClient.put(
        `/users/${id}`,
        datos
    )

    return response.data
}



// Cambiar el estado de un usuario
export const cambiarEstadoUsuario = async ({ id, activo }) => {

    const response = await axiosClient.patch(
        `/users/${id}/estado`,
        { activo }
    );

    return response.data;
};

import { axiosClient } from "../../../api/axiosClient";


export const obtenerUsuarios = async ({ signal } = {}) => {

    const response = await axiosClient.get('/users', {
        signal
    })

    return response.data;
}
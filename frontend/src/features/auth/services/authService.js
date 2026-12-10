

import { axiosClient } from '../../../api/axiosClient';


export const loginRequest = async (credentias) => {

    const response = await axiosClient.post(
        'auth/login',
        credentias
    )

    return response.data;
}
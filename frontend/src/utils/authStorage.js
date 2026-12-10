import { jwtDecode } from 'jwt-decode';


const STORAGE_KEY = 'credit_control_session';


//Guardar Sesion
export const saveSession = (session) => {
    sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(session)
    )
}


//Obtener la sesion del usuario
export const getSession = () => {
    try {
        const session = sessionStorage.getItem(STORAGE_KEY);

        return session ? JSON.parse(session) : null
    } catch (error) {
        return null
    }
}

//Obtener el token mediante la session
export const getToken = () => {
    return getSession()?.token ?? null;
}


//Eliminar Session (cerrar sesion)
export const clearSession = () => {
    sessionStorage.removeItem(STORAGE_KEY);
}


//Verificar expiracion del token
export const isTokenValid = (token) => {
    if(!token) return false

    try {
        const decoded = jwtDecode(token);

        return(
            typeof decoded.exp === 'number' && decoded.exp * 1000 > Date.now()
        )
    } catch (error) {
        return false
    }
}
import { useQuery } from "@tanstack/react-query";
import { obtenerUsuarios } from '../api/usuariosApi'


export const useUsuarios = () => {
    return useQuery({
        queryKey: ['usuarios'],
        
        queryFn: obtenerUsuarios
    })
}
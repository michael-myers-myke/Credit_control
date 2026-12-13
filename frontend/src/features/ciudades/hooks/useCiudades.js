import { useQuery } from '@tanstack/react-query'

import { obtenerCiudades } from '../api/ciudadesApi'


export const useCiudades = () => {

    return useQuery({
        queryKey: ['ciudades'],

        queryFn: obtenerCiudades
    })
}


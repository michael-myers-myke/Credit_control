import {

    useQueries

} from '@tanstack/react-query'


import {

    useAuth

} from '../../../hooks/useAuth'


import {

    consultarDashboard,

    seccionesDashboard

} from '../api/dashboardApi'


import {

    parametrosDashboard

} from '../utils/dashboardFiltros'


// ==========================================
// HOOK PRINCIPAL DEL DASHBOARD
// ==========================================

export function useDashboard(filtros = {}) {


    const {

        usuario,

        sessionId

    } = useAuth()


    const usuarioId = usuario?.id

    const rol = usuario?.rol


    const identidad = {

        usuarioId,

        rol,

        sessionId
    }


    // Determinar qué secciones puede consultar
    // el usuario autenticado.

    const secciones =

        Number.isSafeInteger(usuarioId) &&
        usuarioId > 0 &&
        sessionId

            ? seccionesDashboard(rol)

            : []


    // Validar los filtros seleccionados.

    let params

    let errorFiltros = null


    try {

        params = parametrosDashboard(filtros)

    } catch (error) {

        errorFiltros = error.message
    }


    // ======================================
    // CONSULTAS EN PARALELO
    // ======================================

    const consultas = useQueries({

        queries: params

            ? secciones.map(seccion => ({

                queryKey: [

                    'dashboard',

                    seccion,

                    usuarioId,

                    sessionId,

                    rol,

                    params
                ],


                queryFn: ({ signal }) =>

                    consultarDashboard(

                        seccion,

                        identidad,

                        params,

                        signal
                    ),


                retry: false,

                staleTime: 0,

                gcTime: 0

            }))

            : []
    })


    // ======================================
    // ORGANIZAR RESPUESTAS Y ERRORES
    // ======================================

    const datos = {}

    const errores = {}


    consultas.forEach((consulta, i) => {

        const seccion = secciones[i]


        if (consulta.isError) {

            errores[seccion] = consulta.error

        } else if (consulta.data) {

            datos[seccion] = consulta.data
        }
    })


    // ======================================
    // RESPUESTA DEL HOOK
    // ======================================

    return {

        datos,

        errores,

        errorFiltros,


        autorizado: secciones.length > 0,


        cargando: consultas.some(
            c => c.isPending
        ),


        actualizando: consultas.some(
            c => c.isFetching
        ),


        actualizar: () => Promise.all(

            consultas.map(
                c => c.refetch()
            )
        )
    }
}
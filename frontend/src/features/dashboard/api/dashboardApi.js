import {

    axiosClient,

    capturarSesionSolicitud,

    validarSesionSolicitud

} from '../../../api/axiosClient'


import {

    getSession

} from '../../../utils/authStorage'


// ==========================================
// SECCIONES AUTORIZADAS POR ROL
// ==========================================

export function seccionesDashboard(rol) {

    if (rol === 'admin') {

        return [
            'resumen',
            'evolucion',
            'rendimiento',
            'cartera'
        ]
    }


    if (rol === 'cobrador') {

        return [
            'resumen',
            'evolucion',
            'cartera'
        ]
    }


    return []
}


// ==========================================
// CONSULTA PROTEGIDA DEL DASHBOARD
// ==========================================

export async function consultarDashboard(

    seccion,

    identidad,

    params,

    signal

) {

    const {

        usuarioId,

        rol,

        sessionId

    } = identidad


    // Verificar autorización de la sección.

    if (
        !seccionesDashboard(rol).includes(seccion)
    ) {

        throw new Error(
            'Sección no autorizada.'
        )
    }


    // Capturar la sesión original.

    const sesion =
        capturarSesionSolicitud(usuarioId)


    function verificar() {

        validarSesionSolicitud(sesion)


        if (
            sessionId !== sesion.sessionId ||

            getSession()?.usuario?.rol !== rol
        ) {

            throw new Error(
                'La sesión o el rol cambiaron.'
            )
        }
    }


    // Verificar antes de enviar la solicitud.

    verificar()


    const { data } = await axiosClient.request({

        method: 'get',

        url: '/dashboard/' + seccion,

        params,

        signal,

        usuarioEsperadoId: usuarioId,

        tokenEsperado: sesion.token,

        sessionIdEsperado: sessionId
    })


    // Verificar que la sesión continúa activa.

    verificar()


    // Validar la estructura mínima de la respuesta.

    const valido = seccion === 'rendimiento'

        ? Array.isArray(data?.rutas) &&
          data?.distribucion &&
          data?.destacados

        : seccion === 'evolucion'

            ? Array.isArray(data?.actual)

            : Array.isArray(data?.actual?.rutas)


    if (
        !valido ||
        !data?.periodos?.actual?.hasta
    ) {

        throw new Error(
            'Respuesta inválida de ' +
            seccion +
            '.'
        )
    }


    return data
}
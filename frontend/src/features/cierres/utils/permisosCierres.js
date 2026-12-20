import {
    ROLES
} from '../../../config/roles'

import {
    capturarSesionSolicitud
} from '../../../api/axiosClient'

import {
    getSession
} from '../../../utils/authStorage'


// ==========================================
// PERMISOS DEL MÓDULO CIERRES
// ==========================================

export function puedeOperarCierres(rol, accion) {

    // Reapertura exclusiva para administradores.

    if (accion === 'reabrir') {

        return rol === ROLES.ADMIN

    }


    // Consulta y cierre de jornadas.

    if (
        accion === 'consultar' ||
        accion === 'cerrar'
    ) {

        return (

            rol === ROLES.ADMIN ||

            rol === ROLES.COBRADOR

        )

    }


    // Rechazar acciones desconocidas.

    return false

}


// ==========================================
// VALIDACIÓN DE ACCESO Y SESIÓN
// ==========================================

export function validarAccesoCierres(
    { usuarioId, sessionId },
    accion
) {

    // Validar identidad y vigencia de la sesión.

    const sesion =
        capturarSesionSolicitud(usuarioId)


    // Evitar operaciones de sesiones anteriores.

    if (sesion.sessionId !== sessionId) {

        throw new Error(
            'La sesión cambió. Vuelve a abrir el formulario.'
        )

    }


    // Comprobar permisos del usuario actual.

    if (
        !puedeOperarCierres(

            getSession()?.usuario?.rol,

            accion

        )
    ) {

        throw new Error(
            'No tienes permiso para esta operación de cierres.'
        )

    }


    return sesion

}
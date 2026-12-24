
import { UserCheck, UserX } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmModal } from '../../../components/ui'
import { useCambiarEstadoUsuario } from '../hooks/useCambiarEstadousuario'

export const UsuarioEstadoModal = ({
    isOpen,
    onClose,
    usuario = null
}) => {

    const mutation = useCambiarEstadoUsuario()

    if (!usuario) return null

    const nuevoEstado = !usuario.activo

    const isDeactivating = nuevoEstado === false

    const accion = isDeactivating
        ? 'desactivar'
        : 'activar'

    // Confirmar cambio de estado
    const handleConfirm = () => {

        if (mutation.isPending) return

        mutation.mutate(

            {
                id: usuario.id,
                activo: nuevoEstado
            },

            {
                onSuccess: () => {

                    toast.success(
                        isDeactivating
                            ? 'Usuario desactivado correctamente'
                            : 'Usuario activado correctamente'
                    )

                    mutation.reset()

                    onClose()

                }
            }

        )

    }

    // Cerrar el modal
    const handleClose = () => {

        if (mutation.isPending) return

        mutation.reset()

        onClose()

    }

    // Gestionar errores del servidor
    const status = mutation.error?.response?.status

    const serverError = !mutation.isError
        ? ''
        : status === 400
            ? 'Los datos enviados no son válidos.'
            : status === 401
                ? 'Tu sesión no es válida.'
                : status === 403
                    ? 'No tienes permisos para realizar esta operación.'
                    : status === 404
                        ? 'El usuario no fue encontrado.'
                        : 'No fue posible cambiar el estado del usuario. Intenta nuevamente.'

    return (

        <ConfirmModal

            open={isOpen}

            onClose={handleClose}

            onConfirm={handleConfirm}

            title={
                isDeactivating
                    ? 'Desactivar usuario'
                    : 'Activar usuario'
            }

            message={
                `¿Estás seguro de que deseas ${accion} a ${usuario.nombre}?`
            }

            description={
                isDeactivating
                    ? 'El usuario perderá el acceso al sistema. Sus registros históricos se conservarán.'
                    : 'El usuario podrá volver a acceder al sistema con sus permisos correspondientes.'
            }

            confirmText={
                isDeactivating
                    ? 'Desactivar usuario'
                    : 'Activar usuario'
            }

            variant={
                isDeactivating
                    ? 'danger'
                    : 'primary'
            }

            icon={
                isDeactivating
                    ? UserX
                    : UserCheck
            }

            isSubmitting={mutation.isPending}

            error={serverError}

        />

    )

}

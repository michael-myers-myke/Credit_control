
import { toast } from 'sonner'

import { Modal } from '../../../components/ui'

import { UsuarioForm } from './UsuarioForm'

import { useCrearUsuario } from '../hooks/useCrearUsuario'

import { useActualizarUsuario } from '../hooks/useActualizarUsuario'


export const UsuarioModal = ({
    isOpen,
    onClose,
    usuario = null,
    disableRoleChange = false
}) => {

    // Determinar la operación
    const isEditing = Boolean(usuario)


    // Inicializar las mutaciones
    const crearMutation = useCrearUsuario()

    const actualizarMutation = useActualizarUsuario()


    // Seleccionar la mutación correspondiente
    const mutation = isEditing
        ? actualizarMutation
        : crearMutation


    // Enviar los datos al backend
    const handleSubmit = datos => {

        if (mutation.isPending) return

        const payload = isEditing
            ? {
                id: usuario.id,
                datos: {
                    ...datos,
                    rol: disableRoleChange
                        ? usuario.rol
                        : datos.rol
                }
            }
            : datos


        mutation.mutate(payload, {

            onSuccess: () => {

                toast.success(
                    isEditing
                        ? 'Usuario actualizado correctamente'
                        : 'Usuario creado correctamente'
                )

                mutation.reset()

                onClose()

            }

        })

    }


    // Controlar el cierre del modal
    const handleClose = () => {

        if (mutation.isPending) return

        mutation.reset()

        onClose()

    }


    // Manejar errores del backend
    const status = mutation.error?.response?.status

    const serverError = !mutation.isError
        ? ''
        : status === 403
            ? 'No tienes permisos para realizar esta operación.'
            : status === 401
                ? 'Tu sesión no es válida.'
                : status === 409
                    ? 'Ya existe un usuario con ese correo.'
                    : status === 400
                        ? 'Verifica los datos ingresados.'
                        : status === 404
                            ? 'El usuario no fue encontrado.'
                            : 'No fue posible guardar el usuario. Intenta nuevamente.'


    return (

        <Modal
            open={isOpen}
            onClose={handleClose}
            isSubmitting={mutation.isPending}
            title={
                isEditing
                    ? 'Editar usuario'
                    : 'Nuevo usuario'
            }
            description={
                isEditing
                    ? 'Actualiza la información del usuario.'
                    : 'Registra un nuevo usuario en Credit Control.'
            }
        >

            {isOpen && (

                <UsuarioForm
                    key={usuario?.id ?? 'create'}
                    usuario={usuario}
                    onSubmit={handleSubmit}
                    onCancel={handleClose}
                    isSubmitting={mutation.isPending}
                    serverError={serverError}
                    disableRoleChange={disableRoleChange}

                />

            )}

        </Modal>

    )

}


import { toast } from 'sonner'

import { Modal } from '../../../components/ui'

import { CiudadForm } from './CiudadForm'

import { useCrearCiudad } from '../hooks/useCrearCiudad'

import { useActualizarCiudad } from '../hooks/useActualizarCiudad'


export const CiudadModal = ({
    isOpen,
    onClose,
    ciudad = null
}) => {

    // Determinar la operación
    const isEditing = Boolean(ciudad)


    // Inicializar las mutaciones
    const crearMutation = useCrearCiudad()

    const actualizarMutation = useActualizarCiudad()


    // Seleccionar la mutación correspondiente
    const mutation = isEditing
        ? actualizarMutation
        : crearMutation


    // Enviar los datos al backend
    const handleSubmit = datos => {

        if (mutation.isPending) return


        const payload = isEditing
            ? {
                id: ciudad.id,
                datos
            }
            : datos


        mutation.mutate(payload, {

            onSuccess: () => {

                toast.success(
                    isEditing
                        ? 'Ciudad actualizada correctamente'
                        : 'Ciudad creada correctamente'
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
                    ? 'Ya existe una ciudad con ese nombre y país.'
                    : status === 400
                        ? 'Verifica los datos ingresados.'
                        : status === 404
                            ? 'La ciudad no fue encontrada.'
                            : 'No fue posible guardar la ciudad. Intenta nuevamente.'


    return (

        <Modal
            open={isOpen}
            onClose={handleClose}
            isSubmitting={mutation.isPending}
            title={
                isEditing
                    ? 'Editar ciudad'
                    : 'Nueva ciudad'
            }
            description={
                isEditing
                    ? 'Actualiza la información de la ciudad.'
                    : 'Registra una nueva ciudad en Credit Control.'
            }
        >

            {isOpen && (

                <CiudadForm
                    key={ciudad?.id ?? 'create'}
                    ciudad={ciudad}
                    onSubmit={handleSubmit}
                    onCancel={handleClose}
                    isSubmitting={mutation.isPending}
                    serverError={serverError}
                />

            )}

        </Modal>

    )

}

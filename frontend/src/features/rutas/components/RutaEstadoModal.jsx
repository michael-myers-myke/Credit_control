
import {
    CircleCheck,
    CirclePause
} from 'lucide-react'

import { toast } from 'sonner'

import { ConfirmModal } from '../../../components/ui'

import { useCambiarEstadoRuta } from
    '../hooks/useRutaMutations'


// Obtener mensaje de error del backend
const obtenerMensajeError = error => {

    const status = error?.response?.status

    const message = error?.response?.data?.message


    if (status === 401) {

        return 'Tu sesión no es válida.'

    }


    if (status === 403) {

        return 'No tienes permisos para cambiar el estado de esta ruta.'

    }


    if ([400, 404, 409].includes(status)) {

        return typeof message === 'string' && message.trim()

            ? message

            : 'No fue posible cambiar el estado de la ruta.'

    }


    return 'No fue posible confirmar el cambio de estado. Verifica el listado antes de intentar nuevamente.'

}


export const RutaEstadoModal = ({

    isOpen,

    onClose,

    ruta = null

}) => {

    // 1. Inicializar mutación
    const mutation = useCambiarEstadoRuta()


    // Verificar que exista una ruta válida
    if (!ruta || typeof ruta.activa !== 'boolean') {

        return null

    }


    // 2. Determinar el nuevo estado
    const nuevoEstado = !ruta.activa


    const isDeactivating = nuevoEstado === false


    const accion = isDeactivating
        ? 'desactivar'
        : 'activar'


    // 3. Confirmar cambio de estado
    const handleConfirm = () => {

        if (mutation.isPending) return


        mutation.mutate(

            {

                id: ruta.id,

                activa: nuevoEstado

            },

            {

                onSuccess: () => {

                    toast.success(

                        isDeactivating

                            ? 'Ruta desactivada correctamente'

                            : 'Ruta activada correctamente'

                    )


                    mutation.reset()


                    onClose()

                }

            }

        )

    }


    // 4. Controlar cierre del modal
    const handleClose = () => {

        if (mutation.isPending) return


        mutation.reset()


        onClose()

    }


    // 5. Obtener errores del backend
    const serverError = mutation.isError

        ? obtenerMensajeError(mutation.error)

        : ''


    return (

        <ConfirmModal

            open={isOpen}

            onClose={handleClose}

            onConfirm={handleConfirm}

            title={

                isDeactivating

                    ? 'Desactivar ruta'

                    : 'Activar ruta'

            }

            message={

                `¿Estás seguro de que deseas ${accion} la ruta "${ruta.nombre}"?`

            }

            description={

                isDeactivating

                    ? 'La ruta quedará disponible únicamente para consultas y conservará su historial. No podrá desactivarse si tiene créditos pendientes, cierres contables pendientes o saldo de caja diferente de cero.'

                    : 'La ruta volverá a estar disponible para operaciones. El cobrador asignado debe encontrarse activo y conservar el rol de cobrador.'

            }

            confirmText={

                isDeactivating

                    ? 'Desactivar ruta'

                    : 'Activar ruta'

            }

            variant={

                isDeactivating

                    ? 'danger'

                    : 'primary'

            }

            icon={

                isDeactivating

                    ? CirclePause

                    : CircleCheck

            }

            isSubmitting={mutation.isPending}

            error={serverError}

        />

    )

}

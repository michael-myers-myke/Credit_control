
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MapPin, Globe } from 'lucide-react'

import {
    Input,
    Button
} from '../../../components/ui'

import { ciudadSchema } from '../schemas/ciudadesSchema'


export const CiudadForm = ({
    ciudad = null,
    onSubmit,
    onCancel,
    isSubmitting = false,
    serverError = ''
}) => {

    // Determinar el modo del formulario
    const isEditing = Boolean(ciudad)


    // Configurar React Hook Form
    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm({

        resolver: zodResolver(ciudadSchema),

        defaultValues: {
            nombre: ciudad?.nombre ?? '',
            pais: ciudad?.pais ?? 'Colombia'
        }

    })


    return (

        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
        >

            {/* Nombre de la ciudad */}
            <Input
                label="Nombre de la ciudad"
                placeholder="Ej. Pereira"
                icon={MapPin}
                error={errors.nombre?.message}
                disabled={isSubmitting}
                {...register('nombre')}
            />


            {/* País */}
            <Input
                label="País"
                placeholder="Ej. Colombia"
                icon={Globe}
                error={errors.pais?.message}
                disabled={isSubmitting}
                {...register('pais')}
            />


            {/* Errores del servidor */}
            {serverError && (

                <div
                    role="alert"
                    className="
                        rounded-control
                        border border-red-200
                        bg-red-50 p-3
                        text-sm text-danger
                    "
                >
                    {serverError}
                </div>

            )}


            {/* Botones */}
            <div className="
                flex flex-col-reverse
                sm:flex-row sm:justify-end
                gap-3 pt-5
                border-t border-border
            ">

                <Button
                    type="button"
                    variant="secondary"
                    onClick={onCancel}
                    disabled={isSubmitting}
                >
                    Cancelar
                </Button>


                <Button
                    type="submit"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                >
                    {isSubmitting
                        ? 'Guardando...'
                        : isEditing
                            ? 'Guardar cambios'
                            : 'Crear ciudad'
                    }
                </Button>

            </div>

        </form>

    )

}


import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { User, Mail, Lock } from 'lucide-react'

import {
    Input,
    Button,
    Select
} from '../../../components/ui'

import {
    crearUsuarioSchema,
    actualizarUsuarioSchema
} from '../schemas/usuarioSchema'


const roleOptions = [
    { value: 'admin', label: 'Administrador' },
    { value: 'cobrador', label: 'Cobrador' }
]


export const UsuarioForm = ({
    usuario = null,
    onSubmit,
    onCancel,
    isSubmitting = false,
    serverError = '',
    disableRoleChange = false
}) => {

    // Determinar el modo del formulario
    const isEditing = Boolean(usuario)


    // Seleccionar el schema correspondiente
    const schema = isEditing
        ? actualizarUsuarioSchema
        : crearUsuarioSchema


    // Configuración de React Hook Form
    const {
        register,
        handleSubmit,
        control,
        formState: { errors }
    } = useForm({

        resolver: zodResolver(schema),

        defaultValues: isEditing
            ? {
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol
            }
            : {
                nombre: '',
                email: '',
                password: ''
            }

    })


    return (

        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
        >

            {/* Nombre */}
            <Input
                label="Nombre completo"
                placeholder="Ingresa el nombre"
                icon={User}
                error={errors.nombre?.message}
                disabled={isSubmitting}
                {...register('nombre')}
            />


            {/* Correo electrónico */}
            <Input
                label="Correo electrónico"
                type="email"
                placeholder="usuario@correo.com"
                icon={Mail}
                error={errors.email?.message}
                disabled={isSubmitting}
                {...register('email')}
            />


            {/* Contraseña: únicamente al crear */}
            {!isEditing && (

                <Input
                    label="Contraseña"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres"
                    icon={Lock}
                    error={errors.password?.message}
                    disabled={isSubmitting}
                    {...register('password')}
                />

            )}


            {/* Rol: únicamente al editar */}

            {/* Rol: únicamente al editar */}
            {isEditing && (

                <Controller
                    name="rol"
                    control={control}
                    render={({ field }) => (

                        <div>

                            <Select
                                label="Rol"
                                options={roleOptions}
                                value={field.value}
                                onChange={field.onChange}
                                disabled={
                                    isSubmitting || disableRoleChange
                                }
                            />

                            {disableRoleChange && (

                                <p className="text-xs text-muted mt-2">
                                    No puedes modificar el rol de esta cuenta.
                                </p>

                            )}

                            {errors.rol && (

                                <p className="text-xs text-danger mt-1">
                                    Selecciona un rol válido.
                                </p>

                            )}

                        </div>

                    )}
                />

            )}



            {/* Errores del servidor */}
            {serverError && (

                <div
                    role="alert"
                    className="
                        rounded-control
                        border border-red-200
                        bg-red-50 p-3
                        text-sm text-red-700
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
                            : 'Crear usuario'
                    }

                </Button>

            </div>

        </form>

    )

}

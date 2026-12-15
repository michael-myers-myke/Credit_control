
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    Route,
    MapPin,
    Save,
    AlertCircle
} from 'lucide-react'

import { toast } from 'sonner'

import {
    Modal,
    Input,
    Select,
    Button
} from '../../../components/ui'

import { useCiudades } from
    '../../ciudades/hooks/useCiudades'

import { useUsuarios } from
    '../../usuarios/hooks/useUsuarios'

import {
    useCrearRuta,
    useActualizarRuta
} from '../hooks/useRutaMutations'

import {
    crearRutaSchema,
    actualizarRutaSchema
} from '../schema/rutaSchema'


// Obtener mensajes de error del backend
const obtenerMensajeError = error => {

    const status = error?.response?.status

    const message = error?.response?.data?.message

    if (status === 401) {

        return 'Tu sesión no es válida.'

    }

    if (status === 403) {

        return 'No tienes permisos para realizar esta operación.'

    }

    if ([400, 404, 409].includes(status)) {

        return typeof message === 'string' && message.trim()
            ? message
            : 'Verifica los datos ingresados.'

    }

    return 'No fue posible guardar la ruta. Verifica el listado antes de intentar nuevamente.'

}


export const RutaFormModal = ({

    isOpen,
    onClose,
    ruta = null

}) => {

    // 1. Determinar la operación
    const isEditing = Boolean(ruta)


    // 2. Consultar ciudades
    const {
        data: ciudades = [],
        isPending: isLoadingCiudades,
        isError: isErrorCiudades,
        refetch: refetchCiudades,
        isFetching: isFetchingCiudades
    } = useCiudades()


    // 3. Consultar usuarios
    const {
        data: usuarios = [],
        isPending: isLoadingUsuarios,
        isError: isErrorUsuarios,
        refetch: refetchUsuarios,
        isFetching: isFetchingUsuarios
    } = useUsuarios()


    // 4. Obtener únicamente cobradores activos
    const cobradoresActivos = usuarios.filter(
        usuario =>
            usuario.rol === 'cobrador' &&
            usuario.activo === true
    )


    // 5. Preparar opciones de ciudades
    const ciudadOptions = [

        {
            value: '',
            label: 'Selecciona una ciudad'
        },

        ...ciudades.map(ciudad => ({

            value: String(ciudad.id),

            label: `${ciudad.nombre} (${ciudad.pais})`

        }))

    ]


    // 6. Preparar opciones de cobradores
    const cobradorOptions = [

        {
            value: '',
            label: 'Selecciona un cobrador'
        },

        ...cobradoresActivos.map(cobrador => ({

            value: String(cobrador.id),

            label: cobrador.nombre

        }))

    ]


    // Verificar si el cobrador actual sigue disponible
    const cobradorActualDisponible =

        isEditing && cobradoresActivos.some(
            cobrador =>
                String(cobrador.id) ===
                String(ruta.cobrador_id)
        )


    // 7. Seleccionar esquema de validación
    const schema = isEditing
        ? actualizarRutaSchema
        : crearRutaSchema


    // 8. Inicializar React Hook Form
    const {

        register,
        control,
        handleSubmit,
        setError,

        formState: {
            errors
        }

    } = useForm({

        resolver: zodResolver(schema),

        defaultValues: {

            nombre: ruta?.nombre ?? '',

            cobrador_id: isEditing
                ? String(ruta.cobrador_id ?? '')
                : '',

            ...(!isEditing && {
                id_ciudad: ''
            })

        }

    })


    // 9. Inicializar las mutaciones
    const crearMutation = useCrearRuta()

    const actualizarMutation = useActualizarRuta()


    // Seleccionar mutación correspondiente
    const mutation = isEditing
        ? actualizarMutation
        : crearMutation


    const isSubmitting = mutation.isPending


    // 10. Determinar disponibilidad de catálogos
    const isLoadingCatalogos =

        isLoadingUsuarios ||
        (!isEditing && isLoadingCiudades)


    const isErrorCatalogos =

        isErrorUsuarios ||
        (!isEditing && isErrorCiudades)


    const isFetchingCatalogos =

        isFetchingUsuarios ||
        (!isEditing && isFetchingCiudades)


    const sinCobradores =
        cobradoresActivos.length === 0


    const sinCiudades =
        !isEditing && ciudades.length === 0


    const canSubmit =

        !isSubmitting &&
        !isLoadingCatalogos &&
        !isErrorCatalogos &&
        !isFetchingCatalogos &&
        !sinCobradores &&
        !sinCiudades


    // 11. Enviar formulario
    const onSubmit = datos => {

        if (!canSubmit) return


        // Verificar cobrador disponible
        const cobradorValido = cobradoresActivos.some(
            cobrador =>
                Number(cobrador.id) === datos.cobrador_id
        )

        if (!cobradorValido) {

            setError('cobrador_id', {
                type: 'manual',
                message: 'Selecciona un cobrador activo.'
            })

            return

        }


        // Verificar ciudad al crear
        if (!isEditing) {

            const ciudadValida = ciudades.some(
                ciudad =>
                    Number(ciudad.id) === datos.id_ciudad
            )

            if (!ciudadValida) {

                setError('id_ciudad', {
                    type: 'manual',
                    message: 'Selecciona una ciudad disponible.'
                })

                return

            }

        }


        // Construir payload según la operación
        const payload = isEditing

            ? {

                id: ruta.id,

                datos: {
                    nombre: datos.nombre,
                    cobrador_id: datos.cobrador_id
                }

            }

            : {

                nombre: datos.nombre,
                id_ciudad: datos.id_ciudad,
                cobrador_id: datos.cobrador_id

            }


        mutation.mutate(payload, {

            onSuccess: () => {

                toast.success(

                    isEditing
                        ? 'Ruta actualizada correctamente'
                        : 'Ruta creada correctamente'

                )

                mutation.reset()

                onClose()

            }

        })

    }


    // 12. Controlar cierre del modal
    const handleClose = () => {

        if (isSubmitting) return

        mutation.reset()

        onClose()

    }


    // Reintentar consultas de catálogos
    const handleRetryCatalogos = () => {

        if (isErrorUsuarios) {

            refetchUsuarios()

        }

        if (!isEditing && isErrorCiudades) {

            refetchCiudades()

        }

    }


    // Obtener error de la mutación
    const serverError = mutation.isError

        ? obtenerMensajeError(mutation.error)

        : ''


    return (

        <Modal

            open={isOpen}

            onClose={handleClose}

            isSubmitting={isSubmitting}

            title={
                isEditing
                    ? 'Editar ruta'
                    : 'Nueva ruta'
            }

            description={
                isEditing
                    ? 'Actualiza el nombre y el cobrador asignado.'
                    : 'Registra una nueva ruta de cobro.'
            }

        >

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
                noValidate
            >

                {/* Nombre de la ruta */}

                <Input

                    label="Nombre de la ruta"

                    icon={Route}

                    placeholder="Ej. Ruta Centro"

                    maxLength={100}

                    disabled={isSubmitting}

                    error={errors.nombre?.message}

                    {...register('nombre')}

                />


                {/* Ciudad */}

                {isEditing ? (

                    <div className="space-y-2">

                        <Input

                            label="Ciudad"

                            icon={MapPin}

                            value={
                                ruta.pais
                                    ? `${ruta.ciudad} (${ruta.pais})`
                                    : ruta.ciudad ?? ''
                            }

                            disabled

                            readOnly

                        />

                        <p className="text-xs text-muted">

                            La ciudad no puede modificarse
                            después de crear la ruta.

                        </p>

                    </div>

                ) : (

                    <div className="space-y-1.5">

                        <Controller

                            name="id_ciudad"

                            control={control}

                            render={({ field }) => (

                                <Select

                                    label="Ciudad"

                                    value={field.value}

                                    onChange={field.onChange}

                                    options={ciudadOptions}

                                    disabled={
                                        isSubmitting ||
                                        isLoadingCiudades ||
                                        isErrorCiudades
                                    }

                                />

                            )}

                        />

                        {errors.id_ciudad && (

                            <p
                                role="alert"
                                className="text-xs text-danger"
                            >

                                {errors.id_ciudad.message}

                            </p>

                        )}

                    </div>

                )}


                {/* Cobrador asignado */}

                <div className="space-y-1.5">

                    <Controller

                        name="cobrador_id"

                        control={control}

                        render={({ field }) => (

                            <Select

                                label="Cobrador asignado"

                                value={
                                    cobradorOptions.some(
                                        option =>
                                            option.value === field.value
                                    )
                                        ? field.value
                                        : ''
                                }

                                onChange={field.onChange}

                                options={cobradorOptions}

                                disabled={
                                    isSubmitting ||
                                    isLoadingUsuarios ||
                                    isErrorUsuarios
                                }

                            />

                        )}

                    />

                    {errors.cobrador_id && (

                        <p
                            role="alert"
                            className="text-xs text-danger"
                        >

                            {errors.cobrador_id.message}

                        </p>

                    )}

                    <p className="text-xs text-muted">

                        Solo se muestran cobradores activos.

                    </p>

                </div>


                {/* Cobrador actual no disponible */}

                {isEditing &&
                    !isLoadingUsuarios &&
                    !isErrorUsuarios &&
                    !cobradorActualDisponible && (

                        <div className="
                            rounded-control border
                            border-warning/20 bg-warning/5
                            p-3 text-sm text-warning
                        ">

                            El cobrador actual ({ruta.cobrador})
                            ya no está disponible para asignaciones.
                            Selecciona un cobrador activo para
                            guardar los cambios.

                        </div>

                    )}


                {/* Carga de catálogos */}

                {isLoadingCatalogos && (

                    <p
                        role="status"
                        className="text-sm text-muted"
                    >

                        Cargando información del formulario...

                    </p>

                )}


                {/* Error al cargar catálogos */}

                {isErrorCatalogos && (

                    <div
                        role="alert"
                        className="
                            rounded-control border
                            border-danger/20 bg-danger/5
                            p-3 space-y-3
                        "
                    >

                        <p className="text-sm text-danger">

                            No fue posible cargar las ciudades
                            o los cobradores necesarios.

                        </p>

                        <Button

                            variant="secondary"

                            onClick={handleRetryCatalogos}

                            loading={isFetchingCatalogos}

                        >

                            Reintentar

                        </Button>

                    </div>

                )}


                {/* Catálogos sin registros */}

                {!isLoadingCatalogos &&
                    !isErrorCatalogos &&
                    (sinCobradores || sinCiudades) && (

                        <div className="
                            rounded-control border
                            border-warning/20 bg-warning/5
                            p-3 space-y-2
                            text-sm text-warning
                        ">

                            {sinCobradores && (

                                <p>

                                    No hay cobradores activos.
                                    Registra o activa uno desde
                                    el módulo de Usuarios.

                                </p>

                            )}

                            {sinCiudades && (

                                <p>

                                    No hay ciudades registradas.
                                    Crea una desde el módulo
                                    de Ciudades.

                                </p>

                            )}

                        </div>

                    )}


                {/* Error enviado por el backend */}

                {serverError && (

                    <div
                        role="alert"
                        className="
                            flex items-start gap-2
                            rounded-control border
                            border-danger/20 bg-danger/5
                            p-3 text-sm text-danger
                        "
                    >

                        <AlertCircle
                            size={18}
                            className="shrink-0 mt-0.5"
                        />

                        <p>{serverError}</p>

                    </div>

                )}


                {/* Botones del formulario */}

                <div className="
                    flex justify-end gap-3
                    pt-4 border-t border-border
                ">

                    <Button

                        variant="secondary"

                        onClick={handleClose}

                        disabled={isSubmitting}

                    >

                        Cancelar

                    </Button>

                    <Button

                        type="submit"

                        loading={isSubmitting}

                        disabled={!canSubmit}

                    >

                        {!isSubmitting && <Save size={17} />}

                        {isEditing
                            ? 'Guardar cambios'
                            : 'Crear ruta'
                        }

                    </Button>

                </div>

            </form>

        </Modal>

    )

}


import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    UserRound,
    CreditCard,
    Phone,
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

import { useRutas } from
    '../../rutas/hooks/useRutas'

import { useClientePorId } from
    '../hooks/useClientes'

import {
    useCrearCliente,
    useActualizarCliente
} from '../hooks/useClientesMutations'

import {
    crearClienteSchema,
    actualizarClienteSchema
} from '../schemas/clienteSchema'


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

    return 'No fue posible completar la operación. Verifica el listado antes de intentar nuevamente.'

}


// Mostrar errores de carga o restricciones
const FormularioNoDisponible = ({

    onClose,
    message,
    onRetry,
    isRetrying = false

}) => {

    return (

        <div className="space-y-4">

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

                <p>{message}</p>

            </div>

            <div className="flex justify-end gap-3">

                <Button
                    variant="secondary"
                    onClick={onClose}
                >

                    Cerrar

                </Button>

                {onRetry && (

                    <Button
                        onClick={onRetry}
                        loading={isRetrying}
                    >

                        Reintentar

                    </Button>

                )}

            </div>

        </div>

    )

}


// Formulario interno de creación y edición
const ClienteForm = ({

    isOpen,
    onClose,
    cliente = null,
    rutasActivas = []

}) => {

    // 1. Determinar operación
    const isEditing = Boolean(cliente)


    // 2. Seleccionar esquema
    const schema = isEditing
        ? actualizarClienteSchema
        : crearClienteSchema


    // 3. Inicializar formulario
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

            nombre: cliente?.nombre ?? '',

            documento: cliente?.documento ?? '',

            telefono: cliente?.telefono ?? '',

            direccion: {

                direccion: cliente?.direccion ?? '',

                referencia: cliente?.referencia ?? '',

                latitud: String(
                    cliente?.latitud ?? ''
                ),

                longitud: String(
                    cliente?.longitud ?? ''
                )

            },

            ...(!isEditing && {

                ruta_id: ''

            })

        }

    })


    // 4. Observar ruta seleccionada
    const rutaIdSeleccionada = useWatch({

        control,
        name: 'ruta_id'

    })


    // Obtener información de la ruta
    const rutaSeleccionada = rutasActivas.find(
        ruta =>
            String(ruta.id) ===
            String(rutaIdSeleccionada)
    )


    // 5. Preparar opciones de rutas
    const rutaOptions = [

        {
            value: '',
            label: 'Selecciona una ruta'
        },

        ...rutasActivas.map(ruta => ({

            value: String(ruta.id),

            label: `${ruta.nombre} — ${ruta.ciudad}`

        }))

    ]


    // 6. Inicializar mutaciones
    const crearMutation = useCrearCliente()

    const actualizarMutation = useActualizarCliente()


    const mutation = isEditing
        ? actualizarMutation
        : crearMutation


    const isSubmitting = mutation.isPending


    const canSubmit =

        !isSubmitting &&

        (
            isEditing

                ? cliente.ruta_activa === true

                : Boolean(rutaSeleccionada)
        )


    // 7. Enviar formulario
    const onSubmit = datos => {

        if (!canSubmit) return


        // Verificar ruta disponible al crear
        if (!isEditing) {

            const rutaValida = rutasActivas.some(
                ruta =>
                    Number(ruta.id) === datos.ruta_id &&
                    ruta.activa === true
            )

            if (!rutaValida) {

                setError('ruta_id', {

                    type: 'manual',

                    message: 'Selecciona una ruta activa.'

                })

                return

            }

        }


        // Construir payload explícitamente
        const datosCliente = {

            nombre: datos.nombre,

            documento: datos.documento,

            telefono: datos.telefono,

            direccion: {

                direccion: datos.direccion.direccion,

                referencia: datos.direccion.referencia,

                latitud: datos.direccion.latitud,

                longitud: datos.direccion.longitud

            }

        }


        const payload = isEditing

            ? {

                id: cliente.id,

                datos: datosCliente

            }

            : {

                ...datosCliente,

                ruta_id: datos.ruta_id

            }


        mutation.mutate(payload, {

            onSuccess: () => {

                toast.success(

                    isEditing

                        ? 'Cliente actualizado correctamente'

                        : 'Cliente creado correctamente'

                )

                mutation.reset()

                onClose()

            }

        })

    }


    // 8. Controlar cierre del formulario
    const handleClose = () => {

        if (isSubmitting) return

        mutation.reset()

        onClose()

    }


    // 9. Obtener errores del servidor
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
                    ? 'Editar cliente'
                    : 'Nuevo cliente'
            }

            description={
                isEditing
                    ? 'Actualiza la información personal y la dirección principal.'
                    : 'Registra un cliente en una ruta de cobro.'
            }

        >

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
                noValidate
            >

                {/* Información personal */}

                <section className="space-y-4">

                    <h3 className="text-sm font-semibold text-text">

                        Información personal

                    </h3>

                    <Input

                        label="Nombre completo *"

                        icon={UserRound}

                        placeholder="Nombre del cliente"

                        maxLength={100}

                        disabled={isSubmitting}

                        error={errors.nombre?.message}

                        {...register('nombre')}

                    />


                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                        <Input

                            label="Documento *"

                            icon={CreditCard}

                            placeholder="Documento"

                            maxLength={20}

                            disabled={isSubmitting}

                            error={errors.documento?.message}

                            {...register('documento')}

                        />


                        <Input

                            label="Teléfono"

                            icon={Phone}

                            type="tel"

                            placeholder="Teléfono"

                            maxLength={20}

                            disabled={isSubmitting}

                            error={errors.telefono?.message}

                            {...register('telefono')}

                        />

                    </div>

                </section>


                {/* Asignación de ruta */}

                <section className="
                    space-y-4 pt-4
                    border-t border-border
                ">

                    <h3 className="text-sm font-semibold text-text">

                        Asignación de ruta

                    </h3>


                    {isEditing ? (

                        <div className="space-y-2">

                            <Input

                                label="Ruta"

                                icon={Route}

                                value={cliente.ruta ?? ''}

                                disabled

                                readOnly

                            />

                            <p className="text-xs text-muted">

                                La ruta no puede modificarse
                                después de registrar el cliente.

                            </p>

                        </div>

                    ) : (

                        <div className="space-y-1.5">

                            <Controller

                                name="ruta_id"

                                control={control}

                                render={({ field }) => (

                                    <Select

                                        label="Ruta *"

                                        value={

                                            rutaOptions.some(
                                                option =>
                                                    option.value === field.value
                                            )

                                                ? field.value

                                                : ''

                                        }

                                        onChange={field.onChange}

                                        options={rutaOptions}

                                        disabled={isSubmitting}

                                    />

                                )}

                            />

                            {errors.ruta_id && (

                                <p
                                    role="alert"
                                    className="text-xs text-danger"
                                >

                                    {errors.ruta_id.message}

                                </p>

                            )}

                            <p className="text-xs text-muted">

                                Solo se muestran rutas activas
                                disponibles para tu usuario.

                            </p>

                        </div>

                    )}


                    <Input

                        label="Ciudad"

                        icon={MapPin}

                        value={

                            isEditing

                                ? cliente.ciudad ?? ''

                                : rutaSeleccionada?.ciudad ?? ''

                        }

                        placeholder="Selecciona primero una ruta"

                        disabled

                        readOnly

                    />

                    <p className="text-xs text-muted">

                        La ciudad se determina automáticamente
                        según la ruta.

                    </p>

                </section>


                {/* Dirección principal */}

                <section className="
                    space-y-4 pt-4
                    border-t border-border
                ">

                    <h3 className="text-sm font-semibold text-text">

                        Dirección principal

                    </h3>


                    <Input

                        label="Dirección *"

                        icon={MapPin}

                        placeholder="Calle, carrera, número..."

                        maxLength={200}

                        disabled={isSubmitting}

                        error={errors.direccion?.direccion?.message}

                        {...register('direccion.direccion')}

                    />


                    <Input

                        label="Referencia"

                        placeholder="Información adicional de ubicación"

                        maxLength={200}

                        disabled={isSubmitting}

                        error={errors.direccion?.referencia?.message}

                        {...register('direccion.referencia')}

                    />


                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                        <Input

                            label="Latitud (opcional)"

                            inputMode="decimal"

                            placeholder="Ej. 4.813300"

                            disabled={isSubmitting}

                            error={errors.direccion?.latitud?.message}

                            {...register('direccion.latitud')}

                        />


                        <Input

                            label="Longitud (opcional)"

                            inputMode="decimal"

                            placeholder="Ej. -75.696100"

                            disabled={isSubmitting}

                            error={errors.direccion?.longitud?.message}

                            {...register('direccion.longitud')}

                        />

                    </div>

                    <p className="text-xs text-muted">

                        Puedes dejar las coordenadas vacías
                        si no están disponibles.

                    </p>

                </section>


                {/* Error del backend */}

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


                {/* Botones */}

                <div className="
                    flex flex-wrap justify-end gap-3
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
                            : 'Crear cliente'
                        }

                    </Button>

                </div>

            </form>

        </Modal>

    )

}


// Contenedor para creación
const CrearClienteModal = ({

    isOpen,
    onClose

}) => {

    const {

        data: rutas = [],
        isPending,
        isError,
        isFetching,
        refetch

    } = useRutas()


    // Obtener únicamente rutas activas
    const rutasActivas = rutas.filter(
        ruta => ruta.activa === true
    )


    if (rutas.length > 0 && rutasActivas.length > 0) {

        return (

            <ClienteForm

                isOpen={isOpen}

                onClose={onClose}

                rutasActivas={rutasActivas}

            />

        )

    }


    return (

        <Modal

            open={isOpen}

            onClose={onClose}

            title="Nuevo cliente"

            description="Selecciona una ruta activa para registrar el cliente."

        >

            {isPending || isFetching ? (

                <p
                    role="status"
                    className="text-sm text-muted py-4"
                >

                    Cargando rutas disponibles...

                </p>

            ) : (

                <FormularioNoDisponible

                    onClose={onClose}

                    message={

                        isError

                            ? 'No fue posible consultar las rutas disponibles.'

                            : 'No tienes rutas activas disponibles para registrar clientes.'

                    }

                    onRetry={() => refetch()}

                    isRetrying={isFetching}

                />

            )}

        </Modal>

    )

}


// Contenedor para edición
const EditarClienteModal = ({

    isOpen,
    onClose,
    clienteId

}) => {

    const {

        data: cliente,
        isPending,
        isError,
        error,
        isFetching,
        refetch

    } = useClientePorId(clienteId)


    const puedeEditar =

        cliente?.ruta_activa === true &&

        cliente?.direccion_id != null


    if (cliente && puedeEditar) {

        return (

            <ClienteForm

                isOpen={isOpen}

                onClose={onClose}

                cliente={cliente}

            />

        )

    }


    return (

        <Modal

            open={isOpen}

            onClose={onClose}

            title="Editar cliente"

            description="Consulta la información actual del cliente."

        >

            {isPending || isFetching ? (

                <p
                    role="status"
                    className="text-sm text-muted py-4"
                >

                    Cargando información del cliente...

                </p>

            ) : (

                <FormularioNoDisponible

                    onClose={onClose}

                    message={

                        isError

                            ? obtenerMensajeError(error)

                            : !cliente

                                ? 'No se encontró el cliente.'

                                : cliente.ruta_activa !== true

                                    ? 'No puedes editar clientes de rutas inactivas.'

                                    : 'El cliente no tiene una dirección principal disponible.'

                    }

                    onRetry={() => refetch()}

                    isRetrying={isFetching}

                />

            )}

        </Modal>

    )

}


// Componente principal exportado
export const ClienteFormModal = ({

    isOpen,
    onClose,
    cliente = null

}) => {

    if (!isOpen) return null


    if (cliente) {

        return (

            <EditarClienteModal

                key={cliente.id}

                isOpen={isOpen}

                onClose={onClose}

                clienteId={cliente.id}

            />

        )

    }


    return (

        <CrearClienteModal

            isOpen={isOpen}

            onClose={onClose}

        />

    )

}


import {
    UserRound,
    Contact,
    Route,
    MapPin,
    Clock,
    AlertCircle,
    LoaderCircle
} from 'lucide-react'

import {
    Modal,
    Button,
    Badge
} from '../../../components/ui'

import { useClientePorId } from '../hooks/useClientes'


// Formatear fechas según la zona horaria de Colombia
const formatearFecha = fecha => {

    if (!fecha) return 'Sin información'

    const date = new Date(fecha)

    if (Number.isNaN(date.getTime())) {

        return 'Fecha no disponible'

    }

    return new Intl.DateTimeFormat('es-CO', {

        dateStyle: 'medium',

        timeStyle: 'short',

        timeZone: 'America/Bogota'

    }).format(date)

}


// Componente reutilizable para mostrar un dato
const DetalleCampo = ({

    label,
    value

}) => {

    return (

        <div className="min-w-0">

            <dt className="text-xs text-muted">

                {label}

            </dt>

            <dd className="
                text-sm font-medium
                text-text mt-1 wrap-break-word
            ">

                {value == null || value === ''
                    ? 'Sin información'
                    : value
                }

            </dd>

        </div>

    )

}


// Componente reutilizable para las secciones
const DetalleSeccion = ({

    title,
    icon: Icon,
    children

}) => {

    return (

        <section className="
            space-y-3 pt-4
            border-t border-border
        ">

            <h3 className="
                flex items-center gap-2
                text-sm font-semibold text-text
            ">

                <Icon
                    size={18}
                    className="text-primary"
                />

                {title}

            </h3>

            {children}

        </section>

    )

}


// Contenido del detalle
const ClienteDetalleContenido = ({ cliente }) => {

    return (

        <div className="space-y-5">

            {/* Encabezado del cliente */}

            <div className="flex items-center gap-4">

                <div className="
                    size-14 rounded-xl shrink-0
                    bg-primary/10 text-primary
                    flex items-center justify-center
                ">

                    <UserRound size={28} />

                </div>

                <div className="min-w-0">

                    <h3 className="
                        text-lg font-semibold
                        text-text wrap-break-word
                    ">

                        {cliente.nombre}

                    </h3>

                    <p className="text-sm text-muted">

                        Cliente #{cliente.id}

                    </p>

                </div>

            </div>


            {/* Información personal */}

            <DetalleSeccion
                title="Información personal"
                icon={Contact}
            >

                <dl className="
                    grid grid-cols-1
                    sm:grid-cols-2 gap-4
                ">

                    <DetalleCampo
                        label="Documento"
                        value={cliente.documento}
                    />

                    <DetalleCampo
                        label="Teléfono"
                        value={cliente.telefono}
                    />

                </dl>

            </DetalleSeccion>


            {/* Información de la ruta */}

            <DetalleSeccion
                title="Ruta asignada"
                icon={Route}
            >

                <dl className="
                    grid grid-cols-1
                    sm:grid-cols-2 gap-4
                ">

                    <DetalleCampo
                        label="Ruta"
                        value={cliente.ruta}
                    />

                    <DetalleCampo
                        label="Ciudad"
                        value={cliente.ciudad}
                    />

                    <DetalleCampo

                        label="Estado de la ruta"

                        value={

                            <Badge

                                variant={
                                    cliente.ruta_activa === true
                                        ? 'success'
                                        : 'neutral'
                                }

                            >

                                {cliente.ruta_activa === true

                                    ? 'Activa'

                                    : cliente.ruta_activa === false

                                        ? 'Inactiva'

                                        : 'No disponible'

                                }

                            </Badge>

                        }

                    />

                </dl>

                {cliente.ruta_activa === false && (

                    <div className="
                        rounded-control
                        bg-warning/10 text-warning
                        p-3 text-xs
                        flex items-start gap-2
                    ">

                        <AlertCircle
                            size={16}
                            className="shrink-0"
                        />

                        <p>

                            Este cliente pertenece a una ruta
                            inactiva. Su información está
                            disponible únicamente para consulta.

                        </p>

                    </div>

                )}

            </DetalleSeccion>


            {/* Dirección principal */}

            <DetalleSeccion
                title="Dirección principal"
                icon={MapPin}
            >

                {cliente.direccion_id == null ? (

                    <p className="text-sm text-muted">

                        No hay una dirección principal registrada.

                    </p>

                ) : (

                    <>

                        <dl className="
                            rounded-control
                            border border-border
                            p-3 space-y-3
                        ">

                            <DetalleCampo
                                label="Dirección"
                                value={cliente.direccion}
                            />

                            <DetalleCampo
                                label="Referencia"
                                value={cliente.referencia}
                            />

                        </dl>

                        <dl className="
                            grid grid-cols-1
                            sm:grid-cols-2 gap-4
                        ">

                            <DetalleCampo
                                label="Latitud"
                                value={cliente.latitud}
                            />

                            <DetalleCampo
                                label="Longitud"
                                value={cliente.longitud}
                            />

                        </dl>

                    </>

                )}

            </DetalleSeccion>


            {/* Información de auditoría */}

            <DetalleSeccion
                title="Información de registro"
                icon={Clock}
            >

                <dl className="
                    grid grid-cols-1
                    sm:grid-cols-2 gap-4
                ">

                    <DetalleCampo

                        label="Fecha de creación"

                        value={
                            formatearFecha(cliente.creado_en)
                        }

                    />

                    <DetalleCampo

                        label="Última actualización"

                        value={
                            formatearFecha(cliente.actualizado_en)
                        }

                    />

                    <DetalleCampo

                        label="ID del usuario que registró"

                        value={cliente.creado_por}

                    />

                </dl>

            </DetalleSeccion>

        </div>

    )

}


// Modal principal
export const ClienteDetalleModal = ({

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

    } = useClientePorId(
        isOpen ? clienteId : null
    )


    // Identificar errores de consulta
    const status = error?.response?.status


    const mensajeError =

        status === 404

            ? 'El cliente no existe o no está disponible para tu usuario.'

            : status === 403

                ? 'No tienes permisos para consultar este cliente.'

                : 'No fue posible cargar la información del cliente.'


    return (

        <Modal

            open={isOpen}

            onClose={onClose}

            title="Detalle del cliente"

            description="Consulta la información del cliente registrado."

        >

            <div className="space-y-5">

                {/* Estado de carga */}

                {isPending ? (

                    <div
                        role="status"
                        className="
                            flex flex-col items-center
                            justify-center gap-3 py-10
                        "
                    >

                        <LoaderCircle

                            size={28}

                            className="
                                animate-spin text-primary
                            "

                        />

                        <p className="text-sm text-muted">

                            Cargando información del cliente...

                        </p>

                    </div>

                ) : isError ? (

                    /* Estado de error */

                    <div className="space-y-4">

                        <div
                            role="alert"
                            className="
                                flex items-start gap-2
                                rounded-control
                                border border-danger/20
                                bg-danger/5 text-danger
                                p-3 text-sm
                            "
                        >

                            <AlertCircle
                                size={18}
                                className="shrink-0"
                            />

                            <p>{mensajeError}</p>

                        </div>

                        {![401, 403, 404].includes(status) && (

                            <Button

                                variant="secondary"

                                loading={isFetching}

                                onClick={() => refetch()}

                            >

                                Reintentar

                            </Button>

                        )}

                    </div>

                ) : cliente ? (

                    /* Información del cliente */

                    <ClienteDetalleContenido
                        cliente={cliente}
                    />

                ) : (

                    <p className="text-sm text-muted">

                        No hay información disponible.

                    </p>

                )}


                {/* Botón de cierre */}

                <div className="
                    flex justify-end
                    pt-4 border-t border-border
                ">

                    <Button

                        variant="secondary"

                        onClick={onClose}

                    >

                        Cerrar

                    </Button>

                </div>

            </div>

        </Modal>

    )

}

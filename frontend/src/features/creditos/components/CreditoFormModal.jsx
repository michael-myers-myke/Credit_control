
import { useState, useRef } from 'react'

import { useForm, Controller } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import {
    UserRoundCheck,
    LockKeyhole,
    ArrowRight,
    ArrowLeft,
    Info,
    CircleCheck,
    CircleAlert,
    Search
} from 'lucide-react'

import {
    Modal,
    Button,
    Input,
    Select
} from '../../../components/ui'

import {
    creditoSchema,
    creditoDefaultValues,
    hoyColombia
} from '../schemas/creditosSchema'

import { CreditoStepper } from './CreditoStepper'

import { CreditoPreview } from './CreditoPreview'

import {
    useCrearCreditoSimulado,
    useVistaPreviaCredito,
    useRegistrarCreditoQA,
    useVerificarOperacionCredito
} from '../hooks/useCreditoMutations'

import {
    obtenerMensajeErrorCredito,
    clasificarErrorOperacionCredito
} from '../utils/creditoErrors'

import {
    construirCreditoPayload
} from '../utils/creditoPayload'

import {
    creditoPreviewFixtures
} from '../mocks/creditoPreviewFixtures'

import {
    CREDITOS_DEMO_MODE,
    CREDITOS_QA_CONFIG,
    CREDITOS_PREVIEW_QA_MODE,
    CREDITOS_REGISTRO_QA_MODE
} from '../utils/creditoConfig'


import { useAuth } from '../../../hooks/useAuth'

import {
    obtenerOperacionPendiente,
    guardarOperacionPendiente,
    eliminarOperacionPendiente,
    ejecutarConBloqueoOperacion
} from '../utils/creditoOperacionStorage'

import {
    validarIdentidadSolicitud
} from '../../../api/axiosClient'

import { useQueryClient } from '@tanstack/react-query'

import { toast } from 'sonner'

import {
    useBloqueoContable
} from '../../cierres/hooks/useBloqueoContable'

import {
    BloqueoContableAlert
} from '../../cierres/components/BloqueoContableAlert'

import {
    validarCierreCredito
} from '../utils/cierresCredito'



// Opciones de periodicidad

const periodicidadOptions = [
    {
        value: '',
        label: 'Selecciona una periodicidad'
    },
    {
        value: 'semanal',
        label: 'Semanal'
    },
    {
        value: 'quincenal',
        label: 'Quincenal'
    }
]


export const CreditoFormModal = ({
    isOpen = false,
    onClose,
    cliente,
    operacionRecuperada = null
}) => {

    const { usuario, sessionId } = useAuth()

    // 1. Estados del formulario
    const [currentStep, setCurrentStep] = useState(operacionRecuperada ? 2 : 1)

    const [datosValidados, setDatosValidados] =
        useState(operacionRecuperada?.datos ?? null)

    // Bloqueo inmediato de solicitudes duplicadas
    const submittingRef = useRef(false)


    // Conservar UUID y payload de la operación
    const operacionRef = useRef(operacionRecuperada)


    // Controlar visualmente una operación iniciada
    const [operacionIniciada, setOperacionIniciada] =
        useState(Boolean(operacionRecuperada))


    // Errores locales al preparar la operación
    const [errorOperacion, setErrorOperacion] =
        useState(null)



    const queryClient = useQueryClient()


    // Resultado de la verificación manual
    const [resultadoVerificacion, setResultadoVerificacion] =
        useState(null)


    // Crédito confirmado mediante consulta GET
    const [creditoVerificado, setCreditoVerificado] =
        useState(null)


    // Bloqueo inmediato tras resolver la operación
    const operacionResueltaRef = useRef(false)

    const [registroValidado, setRegistroValidado] =
        useState(null)

    const [procesandoOperacion, setProcesandoOperacion] =
        useState(false)


    // Mutación de verificación
    const {

        mutateAsync: verificarOperacion,

        isPending: isVerificando,

        reset: resetVerificacion

    } = useVerificarOperacionCredito()

    // 3. Mutación de vista previa HTTP

    const vistaPreviaMutation = useVistaPreviaCredito()

    const {
        mutateAsync: solicitarVistaPrevia,
        isPending: isPreviewPending,
        isError: isPreviewError,
        error: previewError,
        data: previewData,
        reset: resetPreview
    } = vistaPreviaMutation


    // 4. Mutaciones de registro

    const registroDemoMutation =
        useCrearCreditoSimulado()

    const registroQAMutation =
        useRegistrarCreditoQA()


    // 5. Determinar el modo de registro

    const registroQAActivo =
        CREDITOS_REGISTRO_QA_MODE &&
        CREDITOS_PREVIEW_QA_MODE

    const registroDemoActivo =
        CREDITOS_DEMO_MODE &&
        !CREDITOS_PREVIEW_QA_MODE &&
        !operacionIniciada

    const registroHabilitado =
        registroQAActivo || registroDemoActivo


    // 6. Seleccionar la mutación correspondiente

    const crearCreditoMutation = registroQAActivo

        ? registroQAMutation

        : registroDemoMutation


    const {
        mutateAsync,
        isPending,
        isSuccess,
        isError,
        error,
        reset: resetMutation
    } = crearCreditoMutation


    // 7. Estado general de procesamiento

    // Estado general de procesamiento

    const registroConfirmado = registroQAActivo

        ? registroValidado !== null ||
        creditoVerificado !== null

        : registroDemoActivo && isSuccess


    // ==========================================
    // PROTECCIÓN DE CIERRES CONTABLES
    // ==========================================

    const fechaContable =
        datosValidados?.fecha_desembolso ?? null


    const verificarCierreRegistro =

        isOpen &&

        registroQAActivo &&

        currentStep === 2 &&

        !operacionIniciada &&

        !registroConfirmado &&

        Boolean(fechaContable)


    const bloqueoRegistro = useBloqueoContable({

        usuarioId: usuario?.id,

        sessionId,

        rutaId: cliente?.ruta_id,

        fecha: fechaContable,

        alcance: 'desde',

        enabled: verificarCierreRegistro

    })


    const isBusy =
        isPending ||
        isPreviewPending ||
        isVerificando ||
        procesandoOperacion

    // mientras su resultado no esté confirmado
    const operacionSinResolver =
        operacionIniciada &&
        !registroConfirmado


    // Impedir editar una operación iniciada o completada
    const bloquearEdicion =
        isBusy ||
        operacionIniciada ||
        registroConfirmado


    // Impedir cerrar una operación sin resolver
    const bloquearCierre = isBusy


    const creditoConfirmado =
        creditoVerificado ??
        registroValidado?.credito ??
        null

    // 8. Configuración de React Hook Form

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: {
            errors
        }
    } = useForm({

        resolver: zodResolver(creditoSchema),

        defaultValues: creditoDefaultValues,

        mode: 'onSubmit',

        reValidateMode: 'onChange',

        shouldUnregister: false

    })


    // 9. Cerrar y limpiar formulario


    // Cerrar y limpiar formulario


    const handleClose = () => {

        if (
            bloquearCierre ||
            submittingRef.current
        ) return


        // No eliminar operaciones pendientes
        // únicamente por cerrar el formulario.

        operacionRef.current = null

        operacionResueltaRef.current = false

        setOperacionIniciada(false)

        setErrorOperacion(null)

        setResultadoVerificacion(null)

        setCreditoVerificado(null)

        setRegistroValidado(null)

        reset(creditoDefaultValues)

        resetMutation()

        resetPreview()

        resetVerificacion()

        setDatosValidados(null)

        setCurrentStep(1)

        onClose?.()

    }





    // 10. Procesar formulario validado

    const onSubmit = async datos => {

        if (!cliente || currentStep !== 1) return

        if (isBusy || submittingRef.current) return

        submittingRef.current = true

        resetMutation()

        resetPreview()

        setDatosValidados(null)

        try {

            // Solicitar vista previa HTTP

            if (CREDITOS_PREVIEW_QA_MODE) {

                const payload = construirCreditoPayload({

                    clienteId: cliente.id,

                    datos

                })

                await solicitarVistaPrevia(payload)

            }


            // Avanzar únicamente si no hubo errores

            setDatosValidados(datos)

            setCurrentStep(2)

        } catch {

            // TanStack Query administra el error.
            // El usuario permanece en el primer paso.

        } finally {

            submittingRef.current = false

        }

    }


    // 11. Regresar al formulario


    // Regresar al formulario
    const handleBack = () => {

        if (
            bloquearEdicion ||
            submittingRef.current ||
            operacionRef.current
        ) return

        resetMutation()

        resetPreview()

        resetVerificacion()

        setResultadoVerificacion(null)

        setCreditoVerificado(null)

        setErrorOperacion(null)

        setDatosValidados(null)

        setCurrentStep(1)

    }



    // 12. Controlar el envío del formulario

    const handleFormSubmit = event => {

        if (
            currentStep !== 1 ||
            isBusy ||
            submittingRef.current
        ) {

            event.preventDefault()

            return

        }

        handleSubmit(onSubmit)(event)

    }


    // 13. Confirmar exclusivamente el registro de prueba



    // Comprobar que la operación local sigue siendo la misma
    const validarOperacionActual = operacion => {

        if (
            operacion.usuarioId !== usuario?.id ||
            operacion.datos.cliente_id !== cliente?.id
        ) {

            throw new Error(
                'La operación no pertenece al contexto actual.'
            )

        }


        validarIdentidadSolicitud(
            operacion.usuarioId
        )


        const pendiente =
            obtenerOperacionPendiente(
                operacion.usuarioId
            )


        if (
            !pendiente ||
            pendiente.idempotencyKey !==
            operacion.idempotencyKey ||
            JSON.stringify(pendiente.datos) !==
            JSON.stringify(operacion.datos)
        ) {

            throw new Error(
                'La operación pendiente cambió. Cierra el formulario y vuelve a consultarla.'
            )

        }

    }


    // Actualizar las consultas afectadas
    // Actualizar las consultas afectadas

    const actualizarConsultasCredito = () => {

        void Promise.allSettled([

            queryClient.invalidateQueries({

                queryKey: ['creditos']

            }),

            queryClient.invalidateQueries({

                queryKey: ['clientes']

            }),

            queryClient.invalidateQueries({

                queryKey: ['caja']

            }),

            queryClient.invalidateQueries({

                queryKey: ['cierres']

            })

        ])

    }


    // Resolver únicamente la operación confirmada
    const limpiarOperacionConfirmada = operacion => {

        try {

            eliminarOperacionPendiente({

                usuarioId: operacion.usuarioId,

                idempotencyKey:
                    operacion.idempotencyKey

            })

        } catch {

            setErrorOperacion(
                'El crédito fue confirmado, pero no se pudo limpiar la operación local.'
            )

        }

    }


    // Confirmar registro con idempotencia


    const handleConfirmar = async () => {

        if (!registroHabilitado) return

        if (currentStep !== 2) return

        if (!datosValidados || !cliente) return

        if (
            isBusy ||
            registroConfirmado ||
            operacionResueltaRef.current ||
            submittingRef.current
        ) return


        if (
            registroQAActivo &&
            !operacionRef.current &&
            !previewData
        ) return


        submittingRef.current = true

        setProcesandoOperacion(true)

        setErrorOperacion(null)

        setResultadoVerificacion(null)


        try {

            if (!registroQAActivo) {

                if (operacionRef.current) {

                    throw new Error(
                        'Una operación pendiente no puede resolverse mediante una simulación.'
                    )

                }

                await mutateAsync({

                    escenario:
                        CREDITOS_QA_CONFIG.escenarioRegistro

                })

                return

            }


            const usuarioId = usuario?.id

            const tokenOriginal =
                validarIdentidadSolicitud(usuarioId)


            await ejecutarConBloqueoOperacion(

                usuarioId,

                async () => {

                    // Comprobar nuevamente la sesión
                    if (
                        validarIdentidadSolicitud(usuarioId) !==
                        tokenOriginal
                    ) {

                        throw new Error(
                            'La sesión cambió antes de iniciar la operación.'
                        )

                    }


                    // Preparar únicamente una operación nueva
                    if (!operacionRef.current) {


                        await validarCierreCredito(

                            bloqueoRegistro,

                            cliente.ruta_id,

                            datosValidados.fecha_desembolso

                        )


                        // Comprobar nuevamente la identidad
                        // después de la consulta asíncrona.

                        if (
                            validarIdentidadSolicitud(usuarioId) !==
                            tokenOriginal
                        ) {

                            throw new Error(
                                'La sesión cambió durante la validación contable.'
                            )

                        }


                        const payload =
                            construirCreditoPayload({

                                clienteId: cliente.id,

                                datos: datosValidados

                            })


                        if (
                            typeof globalThis.crypto?.randomUUID !==
                            'function'
                        ) {

                            throw new Error(
                                'No fue posible generar una clave segura.'
                            )

                        }


                        operacionRef.current =
                            guardarOperacionPendiente({

                                usuarioId,

                                idempotencyKey:
                                    globalThis.crypto.randomUUID(),

                                datos: payload

                            })


                        setOperacionIniciada(true)

                    }


                    const operacion =
                        operacionRef.current


                    validarOperacionActual(operacion)


                    const resultado = await mutateAsync({

                        usuarioId: operacion.usuarioId,

                        idempotencyKey:
                            operacion.idempotencyKey,

                        datos: operacion.datos

                    })


                    // Comprobar identidad después de la respuesta
                    if (
                        validarIdentidadSolicitud(usuarioId) !==
                        tokenOriginal
                    ) {

                        throw new Error(
                            'La sesión cambió durante el registro. Recupera la operación.'
                        )

                    }


                    validarOperacionActual(operacion)


                    // La capa HTTP ya validó el crédito
                    operacionResueltaRef.current = true

                    setRegistroValidado(resultado)


                    limpiarOperacionConfirmada(
                        operacion
                    )


                    actualizarConsultasCredito()


                    toast.success(

                        resultado.reutilizado

                            ? 'Crédito recuperado correctamente.'

                            : 'Crédito registrado correctamente.'

                    )

                }

            )

        } catch (error) {

            if (error?.response?.status === 409 &&
                error.response.data?.codigo === 'SALDO_CREDITO_INSUFICIENTE') {
                setResultadoVerificacion({
                    tipo: 'ausente',
                    mensaje: 'El crédito fue rechazado por saldo insuficiente. Al descartar se verificará de nuevo antes de liberar el formulario.'
                })
            }
            if (!error?.isAxiosError) {

                setErrorOperacion(

                    error?.message ||
                    'No fue posible completar la operación.'

                )

            }

        } finally {

            submittingRef.current = false

            setProcesandoOperacion(false)

        }

    }






    const handleVerificarOperacion = async (descartar = false) => {

        if (!registroQAActivo) return

        if (!operacionSinResolver) return

        if (
            isBusy ||
            registroConfirmado ||
            submittingRef.current ||
            operacionResueltaRef.current
        ) return


        const operacion = operacionRef.current

        if (!operacion) return


        submittingRef.current = true

        setProcesandoOperacion(true)

        setResultadoVerificacion(null)

        setErrorOperacion(null)


        try {

            const usuarioId = operacion.usuarioId

            const tokenOriginal =
                validarIdentidadSolicitud(usuarioId)


            await ejecutarConBloqueoOperacion(

                usuarioId,

                async () => {

                    validarOperacionActual(operacion)


                    const resultado =
                        await verificarOperacion({

                            usuarioId,

                            idempotencyKey:
                                operacion.idempotencyKey,

                            datos: operacion.datos

                        })


                    if (
                        validarIdentidadSolicitud(usuarioId) !==
                        tokenOriginal
                    ) {

                        throw new Error(
                            'La sesión cambió durante la verificación.'
                        )

                    }


                    validarOperacionActual(operacion)


                    if (resultado.estado === 'no_registrada') {
                        if (descartar === true) {
                            eliminarOperacionPendiente({
                                usuarioId,
                                idempotencyKey: operacion.idempotencyKey
                            })
                            toast.success('Intento descartado. Ya puedes crear otro crédito.')
                            onClose?.()
                        } else {
                            setResultadoVerificacion({
                                tipo: 'ausente',
                                mensaje: 'El servidor no encontró el crédito. Puedes descartar el intento o reintentar el registro.'
                            })
                        }
                        return
                    }

                    if (
                        resultado.estado === 'no_verificable'
                    ) {

                        setResultadoVerificacion({

                            tipo: 'advertencia',

                            mensaje:
                                'No fue posible confirmar la existencia del crédito. La operación continuará pendiente.'

                        })

                        return

                    }


                    // El servicio HTTP ya validó el ID
                    // y los datos del crédito.
                    operacionResueltaRef.current = true

                    setCreditoVerificado(
                        resultado.credito
                    )

                    resetMutation()


                    limpiarOperacionConfirmada(
                        operacion
                    )


                    setResultadoVerificacion({

                        tipo: 'success',

                        mensaje:
                            'El crédito ya se encuentra registrado. No se generaron nuevos créditos ni cuotas.'

                    })


                    actualizarConsultasCredito()


                    toast.success(
                        'Operación verificada correctamente.'
                    )

                }

            )

        } catch (error) {

            setResultadoVerificacion({

                tipo: 'error',

                mensaje: error?.isAxiosError

                    ? obtenerMensajeErrorCredito(error)

                    : error?.message ||
                    'No fue posible verificar la operación.'

            })

        } finally {

            submittingRef.current = false

            setProcesandoOperacion(false)

        }

    }




    // 14. Determinar origen de la vista previa

    const preview = CREDITOS_PREVIEW_QA_MODE

        ? previewData ?? null

        : CREDITOS_DEMO_MODE

            ? creditoPreviewFixtures[
            CREDITOS_QA_CONFIG.escenarioPreview
            ]

            : null


    // 15. Determinar si se muestran fixtures

    const isDemoPreview =
        CREDITOS_DEMO_MODE &&
        !CREDITOS_PREVIEW_QA_MODE


    // 16. Verificar cliente seleccionado

    if (!isOpen || !cliente) return null


    return (

        <Modal

            open={isOpen}

            onClose={handleClose}

            isSubmitting={bloquearCierre}

            title="Nuevo crédito"

            description={

                currentStep === 1

                    ? 'Completa la información del registro.'

                    : 'Revisa la información antes de continuar.'

            }

        >

            <form

                noValidate

                className="space-y-5"

                onSubmit={handleFormSubmit}

            >

                {/* Indicador de pasos */}

                <CreditoStepper
                    currentStep={currentStep}
                />


                {/* Cliente seleccionado */}

                <section className="
                    rounded-card border border-border
                    bg-background p-4
                ">

                    <div className="flex items-center gap-3">

                        <div className="
                            size-10 shrink-0
                            rounded-control
                            bg-primary/10 text-primary
                            flex items-center justify-center
                        ">

                            <UserRoundCheck

                                size={21}

                                aria-hidden="true"

                            />

                        </div>


                        <div className="flex-1 min-w-0">

                            <p className="text-xs text-muted">

                                Cliente seleccionado

                            </p>

                            <p className="
                                mt-0.5 font-semibold
                                text-text break-words
                            ">

                                {cliente.nombre}

                            </p>

                            <p className="
                                text-xs text-muted
                                mt-0.5 break-words
                            ">

                                {cliente.documento}

                            </p>

                        </div>


                        <LockKeyhole

                            size={16}

                            className="text-muted shrink-0"

                            aria-hidden="true"

                        />

                    </div>


                    <div className="
                        grid grid-cols-2 gap-3
                        border-t border-border mt-3 pt-3
                    ">

                        <div className="min-w-0">

                            <p className="text-xs text-muted">

                                Ruta

                            </p>

                            <p className="
                                text-sm font-medium
                                mt-0.5 break-words
                            ">

                                {cliente.ruta ?? 'No disponible'}

                            </p>

                        </div>


                        <div className="min-w-0">

                            <p className="text-xs text-muted">

                                Ciudad

                            </p>

                            <p className="
                                text-sm font-medium
                                mt-0.5 break-words
                            ">

                                {cliente.ciudad ?? 'No disponible'}

                            </p>

                        </div>

                    </div>

                </section>


                {/* Contenido dinámico */}

                {currentStep === 1 ? (

                    <>

                        {/* PASO 1: Información del crédito */}

                        <fieldset

                            disabled={isBusy}

                            className="min-w-0 space-y-3"

                        >

                            <h3 className="
                                text-sm font-semibold text-text
                            ">

                                Información del crédito

                            </h3>


                            <div className="
                                grid grid-cols-1
                                sm:grid-cols-2 gap-4
                            ">

                                <Input

                                    id="credito-monto"

                                    label="Capital (COP)"

                                    type="text"

                                    inputMode="decimal"

                                    placeholder="Ej. 100000"

                                    error={errors.monto?.message}

                                    {...register('monto')}

                                />


                                <Input

                                    id="credito-tasa"

                                    label="Tasa de interés (%)"

                                    type="text"

                                    inputMode="decimal"

                                    placeholder="Ej. 10"

                                    error={
                                        errors.tasa_interes?.message
                                    }

                                    {...register('tasa_interes')}

                                />


                                <Input

                                    id="credito-cuotas"

                                    label="Número de cuotas"

                                    type="text"

                                    inputMode="numeric"

                                    placeholder="Ej. 4"

                                    error={
                                        errors.num_cuotas?.message
                                    }

                                    {...register('num_cuotas')}

                                />


                                <div className="min-w-0">

                                    <Controller

                                        name="periodicidad"

                                        control={control}

                                        render={({ field }) => (

                                            <Select

                                                label="Periodicidad"

                                                value={field.value}

                                                options={
                                                    periodicidadOptions
                                                }

                                                onChange={
                                                    field.onChange
                                                }

                                                disabled={isBusy}

                                            />

                                        )}

                                    />


                                    {errors.periodicidad && (

                                        <p

                                            role="alert"

                                            className="
                                                mt-1 text-xs
                                                text-danger
                                            "

                                        >

                                            {
                                                errors.periodicidad.message
                                            }

                                        </p>

                                    )}

                                </div>


                                <div className="sm:col-span-2">

                                    <Input

                                        id="credito-fecha"

                                        label="Fecha de desembolso"

                                        type="date"

                                        max={hoyColombia()}

                                        error={
                                            errors.fecha_desembolso?.message
                                        }

                                        {...register('fecha_desembolso')}

                                    />

                                </div>

                            </div>

                        </fieldset>


                        {/* Error de vista previa HTTP */}

                        {isPreviewError && (

                            <div

                                role="alert"

                                className="
                                    flex items-start gap-2.5
                                    rounded-control
                                    border border-danger/20
                                    bg-danger/5 p-3
                                "

                            >

                                <CircleAlert

                                    size={19}

                                    className="
                                        text-danger shrink-0
                                    "

                                    aria-hidden="true"

                                />


                                <div>

                                    <p className="
                                        text-sm font-medium
                                        text-danger
                                    ">

                                        No fue posible obtener
                                        la vista previa

                                    </p>

                                    <p className="
                                        mt-1 text-xs text-muted
                                    ">

                                        {
                                            obtenerMensajeErrorCredito(
                                                previewError

                                            )
                                        }

                                    </p>

                                </div>

                            </div>

                        )}


                        {/* Información del formulario */}

                        <div className="
                            flex items-start gap-2.5
                            rounded-control bg-background
                            border border-border p-3
                        ">

                            <Info

                                size={17}

                                className="
                                    text-muted shrink-0 mt-0.5
                                "

                                aria-hidden="true"

                            />

                            <p className="
                                text-xs text-muted leading-relaxed
                            ">

                                Podrás revisar la información
                                ingresada antes de continuar.

                            </p>

                        </div>

                    </>

                ) : (

                    <>

                        {/* PASO 2: Vista previa */}


                        {operacionRecuperada ? (

                            <section className="
                                rounded-card border border-border
                                bg-background p-4 space-y-3
                            ">

                                <h3 className="font-semibold text-sm">

                                    Operación recuperada

                                </h3>

                                <p className="text-xs text-muted">

                                    Se muestran los datos originales de la
                                    operación pendiente. El servidor determinará
                                    si ya fue registrada.

                                </p>

                                <dl className="
                                    grid grid-cols-2 gap-3 text-sm
                                ">

                                    <div>

                                        <dt className="text-xs text-muted">
                                            Capital (COP)
                                        </dt>

                                        <dd className="font-medium">
                                            {datosValidados?.monto}
                                        </dd>

                                    </div>

                                    <div>

                                        <dt className="text-xs text-muted">
                                            Tasa de interés
                                        </dt>

                                        <dd className="font-medium">
                                            {datosValidados?.tasa_interes}%
                                        </dd>

                                    </div>

                                    <div>

                                        <dt className="text-xs text-muted">
                                            Número de cuotas
                                        </dt>

                                        <dd className="font-medium">
                                            {datosValidados?.num_cuotas}
                                        </dd>

                                    </div>

                                    <div>

                                        <dt className="text-xs text-muted">
                                            Periodicidad
                                        </dt>

                                        <dd className="font-medium">
                                            {datosValidados?.periodicidad}
                                        </dd>

                                    </div>

                                    <div>

                                        <dt className="text-xs text-muted">
                                            Fecha de desembolso
                                        </dt>

                                        <dd className="font-medium">
                                            {datosValidados?.fecha_desembolso}
                                        </dd>

                                    </div>

                                </dl>

                            </section>

                        ) : (

                            <CreditoPreview

                                datos={datosValidados}

                                preview={preview}

                                isDemo={isDemoPreview}

                            />

                        )}



                        {/* Advertencia según el modo activo */}

                        <div className="
                            flex items-start gap-2.5
                            rounded-control
                            border border-warning/20
                            bg-warning/5 p-3
                        ">

                            <Info

                                size={17}

                                className="
                                    text-warning shrink-0 mt-0.5
                                "

                                aria-hidden="true"

                            />

                            <p className="text-xs text-warning">

                                {import.meta.env.PROD && registroQAActivo
                                    ? 'Al confirmar se registrarán el crédito y sus cuotas. Revisa los datos antes de continuar.'
                                    : registroQAActivo
                                    ? 'Modo QA persistente. La confirmación registra datos ficticios en PostgreSQL. Los reintentos reutilizan la misma clave de idempotencia.'

                                    : CREDITOS_PREVIEW_QA_MODE

                                        ? 'Vista previa de pruebas obtenida del servidor. El registro está deshabilitado.'

                                        : registroDemoActivo

                                            ? 'Modo de demostración. Esta acción no registra créditos ni modifica la base de datos.'

                                            : 'El registro todavía no está habilitado.'

                                }

                            </p>

                        </div>


                        {/* Resultado exitoso */}

                        {registroConfirmado && (

                            <div

                                role="status"

                                className="
                                    flex items-start gap-2.5
                                    rounded-control
                                    border border-success/20
                                    bg-success/5 p-3
                                "

                            >

                                <CircleCheck

                                    size={19}

                                    className="
                                        text-success shrink-0
                                    "

                                    aria-hidden="true"

                                />


                                <div>
                                    <p className="
                                        mt-1 text-xs text-muted
                                    ">
                                        {creditoVerificado

                                            ? 'El servidor confirmó que el crédito ya existe y que sus datos coinciden con la operación original.'

                                            : registroQAActivo

                                                ? registroValidado?.reutilizado

                                                    ? 'La operación ya estaba registrada. No se generaron créditos ni cuotas adicionales.'

                                                    : 'El crédito y sus cuotas fueron registrados correctamente.'

                                                : 'La prueba terminó correctamente. No se registró ningún crédito.'

                                        }

                                    </p>
                                    {registroQAActivo &&
                                        creditoConfirmado?.id != null && (

                                            <p className="
                                                    mt-2 text-xs font-semibold text-success
                                                ">

                                                Crédito #{creditoConfirmado.id}

                                            </p>

                                        )
                                    }

                                </div>

                            </div>

                        )}


                        {/* Error de registro */}

                        {isError && (

                            <div

                                role="alert"

                                className="
                                    flex items-start gap-2.5
                                    rounded-control
                                    border border-danger/20
                                    bg-danger/5 p-3
                                "

                            >

                                <CircleAlert

                                    size={19}

                                    className="
                                        text-danger shrink-0
                                    "

                                    aria-hidden="true"

                                />


                                <div>
                                    <p className="
                                        mt-1 text-xs text-muted
                                    ">

                                        {
                                            obtenerMensajeErrorCredito(
                                                error
                                            )
                                        }

                                    </p>
                                    {operacionSinResolver && (

                                        <p className="
                                                mt-2 text-xs text-muted
                                                leading-relaxed
                                            ">

                                            {
                                                clasificarErrorOperacionCredito(error)
                                                    .mensaje
                                            }

                                        </p>

                                    )}



                                </div>

                            </div>

                        )}


                        {/* Protección de cierres contables */}

                        {verificarCierreRegistro && (

                            <BloqueoContableAlert

                                bloqueo={bloqueoRegistro}

                                fechaOperacion={fechaContable}

                                operacion="registrar este crédito"

                            />

                        )}


                        {/* Error local de preparación */}

                        {errorOperacion && (

                            <div
                                role="alert"
                                className="
                                rounded-control
                                border border-danger/20
                              bg-danger/5 p-3
                                text-xs text-danger
                                "
                            >

                                {errorOperacion}

                            </div>

                        )}



                        {resultadoVerificacion && (

                            <div

                                role="status"

                                className={`
            rounded-card border p-3

            ${resultadoVerificacion.tipo === 'success'

                                        ? 'border-success/20 bg-success/5'

                                        : resultadoVerificacion.tipo === 'error'

                                            ? 'border-danger/20 bg-danger/5'

                                            : 'border-warning/20 bg-warning/5'

                                    }
        `}

                            >

                                <div className="flex items-start gap-2">

                                    {resultadoVerificacion.tipo === 'success' ? (

                                        <CircleCheck
                                            size={18}
                                            className="text-success shrink-0"
                                        />

                                    ) : (

                                        <CircleAlert

                                            size={18}

                                            className={`
                        shrink-0

                        ${resultadoVerificacion.tipo === 'error'

                                                    ? 'text-danger'

                                                    : 'text-warning'

                                                }
                    `}

                                        />

                                    )}


                                    <div>

                                        <p className="text-sm font-medium">

                                            {resultadoVerificacion.tipo === 'success'

                                                ? 'Operación verificada'

                                                : 'Resultado de la verificación'

                                            }

                                        </p>


                                        <p className="
                                            mt-1 text-xs text-muted
                                            leading-relaxed
                                        ">

                                            {resultadoVerificacion.mensaje}

                                        </p>

                                    </div>

                                </div>

                            </div>

                        )}


                        {/* Protección de operación pendiente */}

                        {operacionSinResolver && (

                            <div
                                role="status"
                                className="
                                flex items-start gap-2.5
                                rounded-control
                                border border-warning/20
                              bg-warning/5 p-3
                                "
                            >

                                <Info
                                    size={17}
                                    className="text-warning shrink-0"
                                    aria-hidden="true"
                                />

                                <div>

                                    <p className="
                                        text-sm font-medium text-warning
                                    ">

                                        Operación pendiente de resolución

                                    </p>

                                    <p className="
                                        mt-1 text-xs text-muted
                                        leading-relaxed
                                    ">

                                        La operación se conserva en este navegador.
                                        Puedes reintentar ahora o resolverla más tarde
                                        desde el módulo de clientes.

                                    </p>

                                </div>

                            </div>

                        )}


                    </>

                )}


                {/* Acciones inferiores */}

                <div className="
                    flex flex-wrap justify-end
                    gap-2 border-t border-border pt-4
                ">

                    {currentStep === 1 ? (

                        <>

                            <Button

                                type="button"

                                variant="secondary"

                                disabled={isBusy || !registroQAActivo}

                                onClick={handleClose}

                            >

                                Cancelar

                            </Button>


                            <Button

                                type="submit"

                                loading={isPreviewPending}

                                disabled={isBusy}

                            >

                                {isPreviewPending

                                    ? 'Consultando...'

                                    : 'Vista previa'

                                }

                                {!isPreviewPending && (

                                    <ArrowRight

                                        size={17}

                                        className="shrink-0"

                                        aria-hidden="true"

                                    />

                                )}

                            </Button>

                        </>

                    ) : (

                        <>


                            {operacionSinResolver && (

                                <Button

                                    type="button"

                                    variant="secondary"

                                    onClick={() => handleVerificarOperacion()}

                                    loading={isVerificando}

                                    disabled={isBusy}

                                >

                                    {!isVerificando && (

                                        <Search size={16} />

                                    )}

                                    {isVerificando

                                        ? 'Verificando...'

                                        : 'Verificar operación'

                                    }

                                </Button>

                            )}



                            {operacionSinResolver && resultadoVerificacion?.tipo === 'ausente' && (
                                <Button type="button" variant="secondary" disabled={isBusy}
                                    onClick={() => handleVerificarOperacion(true)}>
                                    Descartar intento
                                </Button>
                            )}

                            {operacionSinResolver && !isBusy && (

                                <Button

                                    type="button"

                                    variant="secondary"

                                    onClick={handleClose}

                                >

                                    Cerrar y conservar

                                </Button>

                            )}

                            <Button

                                type="button"

                                variant="secondary"

                                disabled={bloquearEdicion}

                                onClick={handleBack}

                            >

                                <ArrowLeft

                                    size={17}

                                    className="shrink-0"

                                    aria-hidden="true"

                                />

                                Editar datos

                            </Button>


                            {registroConfirmado ? (

                                <Button

                                    type="button"

                                    disabled={isBusy}

                                    onClick={handleClose}

                                >

                                    {registroQAActivo
                                        ? 'Finalizar registro'
                                        : 'Finalizar prueba'
                                    }

                                </Button>

                            ) : (

                                <Button

                                    type="button"

                                    loading={isPending}

                                    disabled={

                                        isBusy ||

                                        !registroHabilitado ||

                                        (
                                            registroQAActivo &&
                                            !operacionIniciada &&
                                            !previewData
                                        ) ||

                                        (
                                            registroQAActivo &&
                                            !operacionIniciada &&
                                            (
                                                !fechaContable ||
                                                !bloqueoRegistro.permitido
                                            )
                                        )

                                    }

                                    onClick={handleConfirmar}

                                >

                                    {isPending

                                        ? 'Procesando...'

                                        : operacionIniciada || isError || errorOperacion

                                            ? 'Reintentar registro'

                                            : registroQAActivo

                                                ? (import.meta.env.PROD ? 'Confirmar registro' : 'Confirmar registro QA')

                                                : 'Simular registro'

                                    }

                                </Button>

                            )}

                        </>

                    )}

                </div>

            </form>

        </Modal>

    )

}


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
    CircleAlert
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
    useCrearCreditoSimulado
} from '../hooks/useCreditoMutations'


import {
    obtenerMensajeErrorCredito
} from '../utils/creditoErrors'


import {
    creditoPreviewFixtures
} from '../mocks/creditoPreviewFixtures'

import {
    CREDITOS_DEMO_MODE,
    CREDITOS_QA_CONFIG
} from '../utils/creditoConfig'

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
    cliente

}) => {

    // 1. Estados del formulario

    const [currentStep, setCurrentStep] = useState(1)

    const [datosValidados, setDatosValidados] =
        useState(null)


    // 2. Bloqueo inmediato de envíos duplicados

    const submittingRef = useRef(false)


    // 3. Mutación simulada

    const crearCreditoMutation =
        useCrearCreditoSimulado()

    const {

        mutateAsync,

        isPending,

        isSuccess,

        isError,

        error,

        reset: resetMutation

    } = crearCreditoMutation


    // 4. Configuración de React Hook Form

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


    // 5. Cerrar y limpiar formulario

    const handleClose = () => {

        if (isPending || submittingRef.current) return

        reset(creditoDefaultValues)

        resetMutation()

        setDatosValidados(null)

        setCurrentStep(1)

        onClose?.()

    }


    // 6. Avanzar después de validar

    const onSubmit = datos => {

        resetMutation()

        setDatosValidados(datos)

        setCurrentStep(2)

    }


    // 7. Regresar al formulario

    const handleBack = () => {

        if (isPending || submittingRef.current) return

        resetMutation()

        setDatosValidados(null)

        setCurrentStep(1)

    }


    // 8. Controlar el envío del formulario

    const handleFormSubmit = event => {

        if (currentStep !== 1) {

            event.preventDefault()

            return

        }

        handleSubmit(onSubmit)(event)

    }


    // 9. Ejecutar exclusivamente la simulación

    const handleConfirmar = async () => {

        if (!CREDITOS_DEMO_MODE) return

        if (currentStep !== 2) return

        if (!datosValidados || !cliente) return

        if (isPending || isSuccess) return

        if (submittingRef.current) return


        submittingRef.current = true


        try {

            await mutateAsync({

                escenario: CREDITOS_QA_CONFIG.escenarioRegistro

            })

        } catch {

            // TanStack Query administra el error.
            // Se mostrará dentro del modal.

        } finally {

            submittingRef.current = false

        }

    }


    // 10. Verificar cliente seleccionado

    if (!isOpen || !cliente) return null


    return (

        <Modal

            open={isOpen}

            onClose={handleClose}

            isSubmitting={isPending}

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

                        {/* PASO 1 */}

                        <section className="space-y-3">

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

                        </section>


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

                        {/* PASO 2 */}

                        <CreditoPreview

                            datos={datosValidados}

                            preview={

                                CREDITOS_DEMO_MODE

                                    ? creditoPreviewFixtures[
                                    CREDITOS_QA_CONFIG.escenarioPreview
                                    ]

                                    : null

                            }

                        />


                        {/* Advertencia de desarrollo */}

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

                                Modo de prueba. Esta acción
                                no registra créditos ni modifica
                                la base de datos.

                            </p>

                        </div>


                        {/* Resultado exitoso */}

                        {isSuccess && (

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
                                        text-sm font-medium
                                        text-success
                                    ">

                                        Simulación completada

                                    </p>

                                    <p className="
                                        mt-1 text-xs text-muted
                                    ">

                                        La prueba terminó correctamente.
                                        No se registró ningún crédito.

                                    </p>

                                </div>

                            </div>

                        )}


                        {/* Resultado de error */}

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
                                        text-sm font-medium
                                        text-danger
                                    ">

                                        Error en la simulación

                                    </p>

                                    <p className="
                                        mt-1 text-xs text-muted
                                    ">

                                        {obtenerMensajeErrorCredito(error)}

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

                                onClick={handleClose}

                            >

                                Cancelar

                            </Button>


                            <Button type="submit">

                                Vista previa

                                <ArrowRight

                                    size={17}

                                    className="shrink-0"

                                    aria-hidden="true"

                                />

                            </Button>

                        </>

                    ) : (

                        <>

                            <Button

                                type="button"

                                variant="secondary"

                                disabled={isPending}

                                onClick={handleBack}

                            >

                                <ArrowLeft

                                    size={17}

                                    className="shrink-0"

                                    aria-hidden="true"

                                />

                                Editar datos

                            </Button>


                            {isSuccess ? (

                                <Button

                                    type="button"

                                    onClick={handleClose}

                                >

                                    Finalizar prueba

                                </Button>

                            ) : (

                                <Button

                                    type="button"

                                    loading={isPending}

                                    disabled={
                                        isPending ||
                                        !CREDITOS_DEMO_MODE
                                    }

                                    onClick={handleConfirmar}

                                >

                                    {isPending

                                        ? 'Procesando...'

                                        : isError

                                            ? 'Reintentar prueba'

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

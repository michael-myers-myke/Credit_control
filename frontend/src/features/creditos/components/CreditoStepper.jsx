
import { Check } from 'lucide-react'


const steps = [

    {
        id: 1,
        label: 'Información'
    },

    {
        id: 2,
        label: 'Vista previa'
    }

]


export const CreditoStepper = ({

    currentStep = 1

}) => {

    return (

        <nav aria-label="Progreso del formulario">

            <ol className="flex items-center gap-3">

                {steps.map((step, index) => {

                    const isCompleted =
                        currentStep > step.id

                    const isCurrent =
                        currentStep === step.id


                    return (

                        <li

                            key={step.id}

                            aria-current={
                                isCurrent ? 'step' : undefined
                            }

                            className={`
                                flex items-center gap-2
                                ${index === 0 ? 'flex-1' : ''}
                            `}

                        >

                            <div className={`
                                size-8 shrink-0
                                rounded-full
                                flex items-center justify-center
                                text-sm font-semibold

                                ${isCompleted
                                    ? 'bg-success text-white'
                                    : isCurrent
                                        ? 'bg-primary text-white'
                                        : 'bg-background text-muted border border-border'
                                }
                            `}>

                                {isCompleted ? (

                                    <Check
                                        size={17}
                                        aria-hidden="true"
                                    />

                                ) : (

                                    step.id

                                )}

                            </div>


                            <span className={`
                                text-xs sm:text-sm
                                font-medium whitespace-nowrap

                                ${isCurrent || isCompleted
                                    ? 'text-text'
                                    : 'text-muted'
                                }
                            `}>

                                {step.label}

                            </span>


                            {index < steps.length - 1 && (

                                <div

                                    aria-hidden="true"

                                    className={`
                                        flex-1 h-0.5
                                        min-w-3 rounded-full

                                        ${isCompleted
                                            ? 'bg-primary'
                                            : 'bg-border'
                                        }
                                    `}

                                />

                            )}

                        </li>

                    )

                })}

            </ol>

        </nav>

    )

}

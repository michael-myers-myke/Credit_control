
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'


const MODAL_SIZES = {

    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-6xl'

}


export const Modal = ({
    open,
    onClose,
    title,
    children,
    description,
    isSubmitting = false,
    size = 'md'
}) => {

    const dialogRef = useRef(null)
    const titleId = useId()
    const descriptionId = useId()

    const sizeClass =
        MODAL_SIZES[size] ?? MODAL_SIZES.md


    useEffect(() => {

        const dialog = dialogRef.current

        if (!dialog) return

        if (open && !dialog.open) {

            dialog.showModal()

        } else if (!open && dialog.open) {

            dialog.close()

        }

    }, [open])


    const handleClose = () => {

        if (!isSubmitting) {

            onClose()

        }

    }


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={
                description ? descriptionId : undefined
            }
            onCancel={event => {

                event.preventDefault()

                handleClose()

            }}
            className={`
                fixed inset-0 m-auto
                w-[calc(100%-2rem)]
                ${sizeClass}
                max-h-[90vh] overflow-y-auto
                rounded-card bg-surface
                text-text shadow-xl
                backdrop:bg-slate-900/50
            `}
        >

            <div className="p-4 sm:p-5">

                <header className="
                    flex items-start justify-between
                    gap-4 border-b border-border
                    pb-4 mb-4
                ">

                    <div className="min-w-0">

                        <h2
                            id={titleId}
                            className="text-lg font-semibold"
                        >

                            {title}

                        </h2>

                        {description && (

                            <p
                                id={descriptionId}
                                className="text-sm text-muted mt-1"
                            >

                                {description}

                            </p>

                        )}

                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        aria-label="Cerrar modal"
                        className="
                            shrink-0 p-2 rounded-control
                            hover:bg-slate-100
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                        "
                    >

                        <X size={20} />

                    </button>

                </header>

                {children}

            </div>

        </dialog>

    )

}

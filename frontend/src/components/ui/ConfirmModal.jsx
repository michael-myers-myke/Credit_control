
import { AlertTriangle } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './Button'

export const ConfirmModal = ({
    open,
    onClose,
    onConfirm,
    title = 'Confirmar operación',
    message,
    description,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    variant = 'primary',
    icon: Icon = AlertTriangle,
    isSubmitting = false,
    error = ''
}) => {

    const isDanger = variant === 'danger'

    const handleConfirm = () => {

        if (!isSubmitting) {
            onConfirm()
        }

    }

    return (

        <Modal
            open={open}
            onClose={onClose}
            title={title}
            isSubmitting={isSubmitting}
        >

            <div className="space-y-5">

                {/* Icono y mensaje */}
                <div className="flex items-start gap-4">

                    <div
                        className={`
                            shrink-0 flex items-center
                            justify-center w-12 h-12
                            rounded-full
                            ${isDanger
                                ? 'bg-red-100 text-danger'
                                : 'bg-primary/10 text-primary'
                            }
                        `}
                    >
                        <Icon
                            size={24}
                            aria-hidden="true"
                        />
                    </div>

                    <div className="space-y-2">

                        <p className="text-sm font-medium text-text">
                            {message}
                        </p>

                        {description && (
                            <p className="text-sm text-muted">
                                {description}
                            </p>
                        )}

                    </div>

                </div>

                {/* Mensaje de error */}
                {error && (

                    <div
                        role="alert"
                        className="
                            rounded-control
                            border border-red-200
                            bg-red-50 p-3
                            text-sm text-danger
                        "
                    >
                        {error}
                    </div>

                )}

                {/* Botones de confirmacion */}
                <div className="
                    flex flex-col-reverse
                    sm:flex-row sm:justify-end
                    gap-3 pt-5 border-t border-border
                ">

                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        disabled={isSubmitting}
                        autoFocus
                    >
                        {cancelText}
                    </Button>

                    <Button
                        type="button"
                        variant={variant}
                        onClick={handleConfirm}
                        loading={isSubmitting}
                        disabled={isSubmitting}
                    >
                        {isSubmitting
                            ? 'Procesando...'
                            : confirmText
                        }
                    </Button>

                </div>

            </div>

        </Modal>

    )

}

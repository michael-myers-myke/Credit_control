import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export const Modal = ({
    open,
    onClose,
    title,
    children
}) => {
    const dialogRef = useRef(null)
    const titleId = useId()

    useEffect(() => {
        const dialog = dialogRef.current

        if (open && !dialog.open) {
            dialog.showModal()
        } else if (!open && dialog.open) {
            dialog.close()
        }
    }, [open])

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault()
                onClose()
            }}
            className="
        fixed inset-0 m-auto
        w-[calc(100%-2rem)] max-w-lg
        max-h-[90vh] overflow-y-auto
        rounded-card bg-surface
        text-text shadow-xl
        backdrop:bg-slate-900/50
      "
        >
            <div className="p-5">

                <header className="
          flex items-center justify-between
          border-b border-border pb-4 mb-4
        ">
                    <h2 id={titleId} className="text-lg font-semibold">
                        {title}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar modal"
                        className="p-2 rounded-control hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </header>

                {children}

            </div>
        </dialog>
    )
}

import { Inbox } from 'lucide-react'

export const EmptyState = ({
  title = 'No hay registros',
  description = 'Todavía no hay información disponible.',
  icon: Icon = Inbox,
  actions
}) => {

  return (
    <div className="
      flex flex-col items-center
      justify-center text-center
      py-12 px-4
    ">

      <div className="
        size-14 rounded-2xl
        bg-primary/10 text-primary
        flex items-center justify-center
        mb-4
      ">
        <Icon size={26} />
      </div>

      <h3 className="font-semibold text-text">
        {title}
      </h3>

      <p className="text-sm text-muted mt-2 max-w-sm">
        {description}
      </p>

      {actions && (
        <div className="mt-5">
          {actions}
        </div>
      )}

    </div>
  )
}


export const PageHeader = ({
  title,
  description,
  actions
}) => {

  return (
    <div className="
      flex flex-col
      sm:flex-row
      sm:items-center
      sm:justify-between
      gap-4
    ">

      {/* Información de la página */}
      <div className="min-w-0">

        <h1 className="
          text-2xl sm:text-3xl
          font-bold text-text
        ">
          {title}
        </h1>

        {description && (
          <p className="text-muted mt-2">
            {description}
          </p>
        )}

      </div>

      {/* Acciones de la página */}
      {actions && (

        <div className="
          flex flex-wrap
          items-center gap-3
          shrink-0
        ">
          {actions}
        </div>

      )}

    </div>
  )
}

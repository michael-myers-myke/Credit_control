import { useId } from 'react'

export const Input = ({
  label,
  error,
  icon: Icon,
  type = 'text',
  className = '',
  id,
  ...props
}) => {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className="flex flex-col gap-1.5">

      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-text"
        >
          {label}
        </label>
      )}

      <div className="relative">

        {Icon && (
          <Icon
            size={18}
            aria-hidden="true"
            className="
              absolute left-3 top-1/2
              -translate-y-1/2 text-muted
              pointer-events-none
            "
          />
        )}

        <input
          {...props}
          id={inputId}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`
            w-full min-h-11 py-2 pr-3
            bg-surface rounded-control border
            text-sm outline-none
            placeholder:text-muted
            focus:ring-2
            disabled:bg-slate-100
            disabled:cursor-not-allowed
            ${Icon ? 'pl-10' : 'pl-3'}
            ${error
              ? 'border-danger focus:ring-danger/20'
              : 'border-border focus:ring-primary/20 focus:border-primary'
            }
            ${className}
          `}
        />

      </div>

      {error && (
        <span
          id={`${inputId}-error`}
          className="text-xs text-danger"
        >
          {error}
        </span>
      )}

    </div>
  )
}
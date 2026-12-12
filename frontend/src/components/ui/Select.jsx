
import { ChevronDown } from 'lucide-react'

export const Select = ({
  value,
  onChange,
  options = [],
  label,
  disabled = false,
  className = ''
}) => {

  return (
    <label className={`block w-full ${className}`}>

      {label && (
        <span className="block text-sm font-medium text-text mb-2">
          {label}
        </span>
      )}

      <div className="relative">

        <select
          value={value}
          onChange={event => onChange(event.target.value)}
          disabled={disabled}
          aria-label={label || 'Seleccionar opción'}
          className="
            appearance-none w-full h-11
            pl-3 pr-10 bg-surface text-text
            text-sm border border-border
            rounded-lg outline-none
            focus:border-primary
            focus:ring-2 focus:ring-primary/10
            disabled:opacity-50
            cursor-pointer
          "
        >

          {options.map(option => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}

        </select>

        <ChevronDown
          size={17}
          className="
            absolute right-3 top-1/2
            -translate-y-1/2
            text-muted pointer-events-none
          "
        />

      </div>

    </label>
  )
}

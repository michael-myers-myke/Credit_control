
import { Search, X } from 'lucide-react'

export const SearchInput = ({
  value = '',
  onChange,
  placeholder = 'Buscar...',
  className = ''
}) => {

  return (
    <div className={`relative w-full ${className}`}>

      <Search
        size={19}
        className="
          absolute left-3 top-1/2
          -translate-y-1/2 text-muted
          pointer-events-none
        "
      />

      <input
        type="search"
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="
          w-full h-11 pl-10 pr-10
          bg-surface text-text text-sm
          border border-border rounded-lg
          outline-none transition-colors
          focus:border-primary
          focus:ring-2 focus:ring-primary/10
          [&::-webkit-search-cancel-button]:appearance-none
        "
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Limpiar búsqueda"
          className="
            absolute right-3 top-1/2
            -translate-y-1/2 text-muted
            hover:text-text cursor-pointer
          "
        >
          <X size={17} />
        </button>
      )}

    </div>
  )
}

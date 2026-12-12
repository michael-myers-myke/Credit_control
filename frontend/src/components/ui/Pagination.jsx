
import {
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

export const Pagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange
}) => {

  const start = totalItems === 0
    ? 0
    : (currentPage - 1) * pageSize + 1

  const end = Math.min(
    currentPage * pageSize,
    totalItems
  )

  return (
    <div className="
      flex flex-col sm:flex-row
      items-center justify-between
      gap-3 px-4 py-4
      bg-surface border border-border
      rounded-lg
    ">

      <p className="text-sm text-muted">

        Mostrando {start} - {end} de {totalItems} registros

      </p>

      <div className="flex items-center gap-3">

        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Página anterior"
          className="
            size-9 flex items-center justify-center
            rounded-lg border border-border
            text-text hover:bg-background
            disabled:opacity-40
            disabled:cursor-not-allowed
          "
        >
          <ChevronLeft size={18} />
        </button>

        <span className="text-sm text-muted">

          Página {currentPage} de {totalPages}

        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Página siguiente"
          className="
            size-9 flex items-center justify-center
            rounded-lg border border-border
            text-text hover:bg-background
            disabled:opacity-40
            disabled:cursor-not-allowed
          "
        >
          <ChevronRight size={18} />
        </button>

      </div>

    </div>
  )
}

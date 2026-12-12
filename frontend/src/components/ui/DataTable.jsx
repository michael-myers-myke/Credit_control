
import { LoaderCircle } from 'lucide-react'

import { EmptyState } from '../common/EmptyState'

export const DataTable = ({
  columns = [],
  data = [],
  rowKey = 'id',
  isLoading = false,
  emptyTitle = 'No hay registros',
  emptyDescription = 'No encontramos información disponible.'
}) => {

  return (
    <div className="
      w-full overflow-x-auto
      bg-surface border border-border
      rounded-card shadow-card
    ">

      <table className="
        w-full text-sm text-left
        border-collapse
      ">

        {/* Encabezados */}
        <thead className="
          bg-background text-muted
          border-b border-border
        ">

          <tr>
            {columns.map(column => (

              <th
                key={column.key}
                scope="col"
                className="
                  px-5 py-4 font-semibold
                  whitespace-nowrap
                "
              >
                {column.header}
              </th>

            ))}
          </tr>

        </thead>

        {/* Contenido */}
        <tbody className="divide-y divide-border">

          {isLoading ? (

            <tr>
              <td colSpan={columns.length || 1}>

                <div className="
                  flex items-center justify-center
                  gap-3 py-12 text-muted
                ">

                  <LoaderCircle
                    size={22}
                    className="animate-spin text-primary"
                  />

                  Cargando información...

                </div>

              </td>
            </tr>

          ) : data.length === 0 ? (

            <tr>
              <td colSpan={columns.length || 1}>

                <EmptyState
                  title={emptyTitle}
                  description={emptyDescription}
                />

              </td>
            </tr>

          ) : (

            data.map(row => (

              <tr
                key={row[rowKey]}
                className="
                  hover:bg-background
                  transition-colors
                "
              >

                {columns.map(column => (

                  <td
                    key={column.key}
                    className="px-5 py-4 text-text"
                  >

                    {column.render
                      ? column.render(row)
                      : row[column.key] ?? '—'
                    }

                  </td>

                ))}

              </tr>

            ))

          )}

        </tbody>

      </table>

    </div>
  )
}

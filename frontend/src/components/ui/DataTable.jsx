
import { LoaderCircle } from 'lucide-react'

import { EmptyState } from '../common/EmptyState'


export const DataTable = ({

  columns = [],
  data = [],
  rowKey = 'id',
  isLoading = false,

  emptyTitle = 'No hay registros',
  emptyDescription = 'No encontramos información disponible.',

  // Nuevas propiedades visuales
  density = 'normal',
  embedded = false

}) => {

  // 1. Configuración de densidad

  const isCompact = density === 'compact'

  const headerSpacing = isCompact
    ? 'px-4 py-3'
    : 'px-5 py-4'

  const cellSpacing = isCompact
    ? 'px-4 py-2.5'
    : 'px-5 py-4'


  // 2. Configuración del contenedor

  const containerStyles = embedded
    ? ''
    : 'border border-border rounded-card shadow-card'


  return (

    <div className={`
      w-full min-w-0 overflow-x-auto
      bg-surface
      ${containerStyles}
    `}>

      <table className="
        responsive-table w-full text-sm text-left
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
                className={`
                  ${headerSpacing} ${column.headerClassName ?? ''}
                  font-semibold whitespace-nowrap
                `}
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

                <div
                  role="status"
                  className="
                    flex items-center justify-center
                    gap-3 py-12 text-muted
                  "
                >

                  <LoaderCircle
                    size={22}
                    className="animate-spin text-primary"
                    aria-hidden="true"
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
                  record-row hover:bg-background
                  transition-colors
                "
              >

                {columns.map(column => (

                  <td
                    key={column.key}
                    data-label={column.header}
                    className={`
                      ${cellSpacing}
                      text-text
                    `}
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


import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, ArrowRight } from 'lucide-react'

import { useAuth } from '../../../hooks/useAuth'

import {
  Button,
  Pagination,
  Modal,
  Badge
} from '../../../components/ui'

import { PageHeader } from
  '../../../components/common/PageHeader'

import { ErrorState } from
  '../../../components/common/ErrorState'

import { usePagination } from
  '../../../hooks/usePagination'

import { CreditosStats } from
  '../components/CreditosStats'

import { CreditosFilters } from
  '../components/CreditosFilters'

import { CreditosTable } from
  '../components/CreditosTable'

import { useCreditos } from
  '../hooks/useCreditos'

import { useCreditosFilters } from
  '../hooks/useCreditosFilters'

import { creditosMock } from
  '../mocks/creditosMock.js'

import {
  formatMonto,
  formatFecha,
  formatTasa,
  formatPeriodicidad,
  obtenerConfigEstado
} from '../utils/creditoFormatters'


import {
    CREDITOS_DEMO_MODE
} from '../utils/creditoConfig'


// Modo ficticio exclusivamente en desarrollo


const EMPTY_CREDITOS = []


export const CreditosPage = () => {

  // 1. Usuario autenticado y navegación
  const { usuario } = useAuth()

  const navigate = useNavigate()

  const canManage =
    usuario?.rol === 'admin' ||
    usuario?.rol === 'cobrador'


  // 2. Consulta real
  const query = useCreditos({
    enabled: canManage && !CREDITOS_DEMO_MODE
  })


  // 3. Seleccionar una única fuente de datos
  const creditos = !canManage
    ? EMPTY_CREDITOS
    : CREDITOS_DEMO_MODE
      ? creditosMock
      : query.data ?? EMPTY_CREDITOS

  const isPending = !CREDITOS_DEMO_MODE && query.isPending

  const isError = !CREDITOS_DEMO_MODE && query.isError


  // 4. Administrar filtros
  const {

    search,
    setSearch,

    route,
    setRoute,

    status,
    setStatus,

    date,
    setDate,

    routeOptions,
    filteredCreditos,
    hasFilters,

    clearFilters

  } = useCreditosFilters(creditos)


  // 5. Administrar paginación
  const {

    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
    resetPage

  } = usePagination(filteredCreditos, 10)


  // 6. Detalle provisional
  const [detalleId, setDetalleId] = useState(null)

  const creditoSeleccionado = creditos.find(
    credito => credito.id === detalleId
  )

  const estadoSeleccionado = creditoSeleccionado
    ? obtenerConfigEstado(creditoSeleccionado)
    : null


  // 7. Funciones para modificar filtros
  const handleSearchChange = value => {

    setSearch(value)
    resetPage()

  }

  const handleRouteChange = value => {

    setRoute(value)
    resetPage()

  }

  const handleStatusChange = value => {

    setStatus(value)
    resetPage()

  }

  const handleDateChange = value => {

    setDate(value)
    resetPage()

  }

  const handleClearFilters = () => {

    clearFilters()
    resetPage()

  }


  // 8. Consultar registro
  const handleVerCredito = credito => {

    if (!canManage) return

    if (
      !Number.isInteger(credito?.id) ||
      credito.id <= 0 ||
      credito.id > 2147483647
    ) {
      return
    }

    setDetalleId(credito.id)

  }


  // 9. Navegar al módulo Clientes
  const handleIrAClientes = () => {

    navigate('/clientes')

  }


  // 10. Cerrar detalle
  const handleCerrarDetalle = () => {

    setDetalleId(null)

  }


  // 11. Validación de permisos
  if (!canManage) {

    return (

      <ErrorState
        title="Acceso no disponible"
        description="No tienes permisos para consultar créditos."
      />

    )

  }


  return (

    <div className="space-y-5">

      {/* Encabezado principal */}
      <PageHeader

        title="Créditos"

        description={
          usuario?.rol === 'admin'
            ? 'Consulta y seguimiento de créditos registrados.'
            : 'Consulta y seguimiento de créditos de tus rutas.'
        }

        actions={

          <Button
            variant="secondary"
            onClick={handleIrAClientes}
            title="Ir al módulo Clientes"
          >

            <Users size={18} />

            Ir a clientes

            <ArrowRight size={16} />

          </Button>

        }

      />


      {/* Identificación de datos ficticios */}
      {CREDITOS_DEMO_MODE  && (

        <div
          className="
            rounded-control border border-warning/20
            bg-warning/10 px-3 py-2
            text-xs text-warning
          "
          role="status"
        >

          <strong>Modo demostración:</strong>

          {' '}los registros de esta pantalla son ficticios.

        </div>

      )}


      {/* Estado de error */}
      {isError ? (

        <ErrorState

          title="Error al cargar los créditos"

          description={
            query.error?.response?.status === 403
              ? 'No tienes permisos para consultar los créditos.'
              : 'No fue posible consultar los créditos.'
          }

          onRetry={() => query.refetch()}

          isRetrying={query.isFetching}

        />

      ) : (

        <>

          {/* Indicadores generales */}
          {!isPending && (

            <CreditosStats
              creditos={creditos}
            />

          )}


          {/* Contenedor principal del listado */}
          <section
            aria-labelledby="listado-creditos"
            className="
              min-w-0
              rounded-card
              border border-border
              bg-surface
              shadow-card
            "
          >

            {/* Encabezado del listado */}
            <div className="
              flex flex-wrap items-center
              justify-between gap-2
              px-4 py-4 sm:px-5
            ">

              <h2
                id="listado-creditos"
                className="text-base font-semibold text-text"
              >

                Listado de créditos

              </h2>

              {!isPending && (

                <span className="text-sm text-muted">

                  {totalItems}

                  {' '}

                  {totalItems === 1 ? 'registro' : 'registros'}

                </span>

              )}

            </div>


            {/* Filtros */}
            {!isPending && (

              <div className="
                border-b border-border
                px-4 pb-4 sm:px-5
              ">

                <CreditosFilters

                  search={search}
                  onSearchChange={handleSearchChange}

                  route={route}
                  onRouteChange={handleRouteChange}
                  routeOptions={routeOptions}

                  status={status}
                  onStatusChange={handleStatusChange}

                  date={date}
                  onDateChange={handleDateChange}

                  onClear={handleClearFilters}

                />

              </div>

            )}


            {/* Tabla de créditos */}
            <div className="min-w-0 overflow-x-auto">

              <CreditosTable

                creditos={paginatedData}

                isLoading={isPending}

                hasFilters={hasFilters}

                canManage={canManage}

                onView={handleVerCredito}

              />

            </div>


            {/* Paginación */}
            {!isPending && totalItems > 0 && (

              <div className="
                border-t border-border
                px-4 py-3 sm:px-5
              ">

                <Pagination

                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={pageSize}

                  onPageChange={goToPage}

                />

              </div>

            )}

          </section>


          {/* Advertencia del contrato real */}
          {!CREDITOS_DEMO_MODE  && !isPending && (

            <p className="text-xs text-muted">

              Los indicadores utilizan el estado disponible
              en la API. El estado derivado todavía está
              pendiente de integración.

            </p>

          )}

        </>

      )}


      {/* Modal provisional de solo lectura */}
      {creditoSeleccionado && !isError && (

        <Modal

          open={true}

          onClose={handleCerrarDetalle}

          title={`Crédito #${creditoSeleccionado.id}`}

          description={
            CREDITOS_DEMO_MODE 
              ? 'Información ficticia de demostración.'
              : 'Resumen del registro seleccionado.'
          }

        >

          <dl className="grid grid-cols-2 gap-4">

            {[
              ['Cliente', creditoSeleccionado.cliente],
              ['Documento', creditoSeleccionado.documento],
              ['Ruta', creditoSeleccionado.ruta],
              ['Ciudad', creditoSeleccionado.ciudad],
              ['Monto', formatMonto(creditoSeleccionado.monto)],
              ['Tasa', formatTasa(creditoSeleccionado.tasa_interes)],
              ['Cuotas', creditoSeleccionado.num_cuotas],
              [
                'Periodicidad',
                formatPeriodicidad(creditoSeleccionado.periodicidad)
              ],
              [
                'Fecha',
                formatFecha(creditoSeleccionado.fecha_desembolso)
              ]
            ].map(([label, value]) => (

              <div key={label} className="min-w-0">

                <dt className="text-sm text-muted">

                  {label}

                </dt>

                <dd className="mt-1 break-words font-medium">

                  {value ?? 'No disponible'}

                </dd>

              </div>

            ))}


            <div>

              <dt className="mb-1 text-sm text-muted">

                Estado

              </dt>

              <dd>

                <Badge variant={estadoSeleccionado.variant}>

                  {estadoSeleccionado.label}

                </Badge>

              </dd>

            </div>

          </dl>


          {/* Acciones del modal */}
          <div className="
            mt-5 flex justify-end
            border-t border-border pt-4
          ">

            <Button
              variant="secondary"
              onClick={handleCerrarDetalle}
            >

              Cerrar

            </Button>

          </div>

        </Modal>

      )}

    </div>

  )

}

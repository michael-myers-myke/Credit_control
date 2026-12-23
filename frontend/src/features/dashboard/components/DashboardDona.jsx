import {
  useId,
  useState,
} from 'react'

import {
  ChartPie,
} from 'lucide-react'

import {
  formatMontoCaja,
} from '../../caja/utils/cajaFormatters'

import {
  formatearPorcentajeDistribucion,
} from '../utils/dashboardDistribucion'

import {
  useAnimacionDashboard,
} from '../hooks/useAnimacionDashboard'

// ==========================================
// CONFIGURACIÓN DE LA GRÁFICA
// ==========================================

const RADIO = 82

const CIRCUNFERENCIA = 2 * Math.PI * RADIO

const GROSOR_NORMAL = 25

const GROSOR_ACTIVO = 32

// ==========================================
// CONSTRUCCIÓN DE SEGMENTOS
// ==========================================

function construirSegmentos(segmentos) {
  if (!Array.isArray(segmentos)) {
    return []
  }

  const validos = segmentos.filter(
    (segmento) =>
      Number.isFinite(segmento?.valor) &&
      segmento.valor > 0,
  )

  const total = validos.reduce(
    (acumulado, segmento) =>
      acumulado + segmento.valor,
    0,
  )

  if (total <= 0) {
    return []
  }

  let acumulado = 0

  return validos.map((segmento, indice) => {
    const proporcion = segmento.valor / total

    const longitud =
      proporcion * CIRCUNFERENCIA

    const separacion = validos.length > 1
      ? Math.min(4, longitud * 0.15)
      : 0

    const desplazamiento = acumulado

    acumulado += longitud

    return {
      ...segmento,

      indice,

      longitud: longitud - separacion,

      desplazamiento,
    }
  })
}

// ==========================================
// ESTADO VACÍO
// ==========================================

function DonaVacia() {
  return (
    <div
      className="
        relative mx-auto flex
        h-48 w-48 max-w-full
        items-center justify-center
        sm:h-50 sm:w-50
      "
    >
      <div
        aria-hidden="true"
        className="
          absolute inset-4
          rounded-full border-18
          border-slate-100
        "
      />

      <div
        className="
          relative flex flex-col
          items-center justify-center
          gap-2 text-center
        "
      >
        <div
          className="
            flex h-11 w-11
            items-center justify-center
            rounded-xl bg-slate-50
          "
        >
          <ChartPie
            size={24}
            className="text-slate-300"
            aria-hidden="true"
          />
        </div>

        <span
          className="
            text-sm font-medium
            text-slate-500
          "
        >
          Sin datos
        </span>
      </div>
    </div>
  )
}

// ==========================================
// SEGMENTOS SVG
// ==========================================

function SegmentosDona({
  datos,
  id,
  progreso,
  indiceActual,
  onActivar,
  onSeleccionar,
}) {
  const recorrido = CIRCUNFERENCIA * progreso

  return (
    <svg
      viewBox="0 0 224 224"
      className="h-full w-full overflow-visible"
      role="img"
      aria-labelledby={`titulo-${id}`}
      onMouseLeave={() => onActivar(null)}
    >
      <title id={`titulo-${id}`}>
        {datos.map((segmento) =>
          `${segmento.nombre}: ${
            formatearPorcentajeDistribucion(
              segmento.porcentaje,
            )
          }`,
        ).join(', ')}
      </title>

      {/* Degradados */}

      <defs>
        {datos.map((segmento) => (
          <linearGradient
            key={segmento.indice}
            id={`dona-${id}-${segmento.indice}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop
              offset="0%"
              stopColor={segmento.color}
              stopOpacity={0.8}
            />

            <stop
              offset="100%"
              stopColor={segmento.color}
              stopOpacity={1}
            />
          </linearGradient>
        ))}
      </defs>

      {/* Círculo de fondo */}

      <circle
        cx="112"
        cy="112"
        r={RADIO}
        fill="none"
        stroke="#f1f5f9"
        strokeWidth={GROSOR_NORMAL}
      />

      {/* Segmentos animados */}

      <g transform="rotate(-90 112 112)">
        {datos.map((segmento) => {
          const esActivo =
            indiceActual === segmento.indice

          const atenuado =
            indiceActual !== null &&
            !esActivo

          const longitudVisible = Math.max(
            0,
            Math.min(
              segmento.longitud,
              recorrido - segmento.desplazamiento,
            ),
          )

          return (
            <circle
              key={
                segmento.clave ??
                segmento.rutaId ??
                segmento.indice
              }
              cx="112"
              cy="112"
              r={RADIO}
              fill="none"
              stroke={
                `url(#dona-${id}-${segmento.indice})`
              }
              strokeWidth={
                esActivo
                  ? GROSOR_ACTIVO
                  : GROSOR_NORMAL
              }
              strokeDasharray={
                `${longitudVisible} ${
                  CIRCUNFERENCIA - longitudVisible
                }`
              }
              strokeDashoffset={
                -segmento.desplazamiento
              }
              opacity={
                longitudVisible === 0
                  ? 0
                  : atenuado
                    ? 0.3
                    : 1
              }
              data-segmento={segmento.indice}
              className="
                cursor-pointer
                transition-[stroke-width,opacity]
                duration-200 ease-out
                motion-reduce:transition-none
              "
              onMouseEnter={() =>
                onActivar(segmento.indice)
              }
              onClick={() =>
                onSeleccionar(segmento.indice)
              }
            >
              <title>
                {segmento.nombre}
                {' · '}
                {formatMontoCaja(segmento.valor)}
                {' · '}
                {formatearPorcentajeDistribucion(
                  segmento.porcentaje,
                )}
              </title>
            </circle>
          )
        })}
      </g>
    </svg>
  )
}

// ==========================================
// INFORMACIÓN CENTRAL
// ==========================================

function CentroDona({
  segmento,
  porcentajeCentral,
  etiquetaCentral,
  progreso,
}) {
  const porcentaje = segmento
    ? segmento.porcentaje
    : porcentajeCentral

  const etiqueta = segmento
    ? segmento.nombre
    : etiquetaCentral

  const porcentajeVisible =
    Number.isFinite(porcentaje)
      ? porcentaje * progreso
      : null

  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none absolute
        inset-0 flex flex-col
        items-center justify-center
        text-center
      "
    >
      <p
        data-testid="porcentaje-central"
        className="
          text-xl font-bold
          tracking-tight tabular-nums
          transition-colors duration-200
          motion-reduce:transition-none
          sm:text-2xl
        "
        style={{
          color: segmento?.color ?? '#0f172a',
        }}
      >
        {formatearPorcentajeDistribucion(
          porcentajeVisible,
        )}
      </p>

      <p
        className="
          mt-1 max-w-24
          truncate text-xs
          font-medium text-slate-500
        "
      >
        {etiqueta}
      </p>
    </div>
  )
}

// ==========================================
// LEYENDA INTERACTIVA
// ==========================================

function LeyendaDona({
  datos,
  indiceActual,
  seleccionado,
  onActivar,
  onSeleccionar,
}) {
  return (
    <div
      className="
        max-h-52 space-y-1
        overflow-y-auto pr-1
      "
    >
      {datos.map((segmento) => {
        const esActivo =
          indiceActual === segmento.indice

        return (
          <button
            key={
              segmento.clave ??
              segmento.rutaId ??
              segmento.indice
            }
            type="button"
            aria-pressed={
              seleccionado === segmento.indice
            }
            onMouseEnter={() =>
              onActivar(segmento.indice)
            }
            onMouseLeave={() => onActivar(null)}
            onFocus={() =>
              onActivar(segmento.indice)
            }
            onBlur={() => onActivar(null)}
            onClick={() =>
              onSeleccionar(segmento.indice)
            }
            className={`
              flex w-full items-center
              justify-between gap-3
              rounded-xl px-3 py-2
              text-left transition-colors
              duration-200
              focus-visible:ring-2
              focus-visible:ring-indigo-400
              focus-visible:outline-none
              motion-reduce:transition-none
              ${
                esActivo
                  ? 'bg-slate-100'
                  : 'hover:bg-slate-50'
              }
            `}
          >
            <div
              className="
                flex min-w-0
                items-center gap-2.5
              "
            >
              <span
                className={`
                  h-2.5 w-2.5 shrink-0
                  rounded-full
                  transition-transform
                  duration-200
                  motion-reduce:transition-none
                  ${
                    esActivo
                      ? 'scale-125'
                      : 'scale-100'
                  }
                `}
                style={{
                  backgroundColor: segmento.color,
                }}
              />

              <div className="min-w-0">
                <p
                  className="
                    truncate text-sm
                    font-medium text-slate-700
                  "
                  title={segmento.nombre}
                >
                  {segmento.nombre}
                </p>

                <p
                  className="
                    mt-0.5 text-xs
                    tabular-nums text-slate-500
                  "
                >
                  {formatMontoCaja(segmento.valor)}
                </p>
              </div>
            </div>

            <span
              className="
                shrink-0 text-sm
                font-semibold tabular-nums
              "
              style={{
                color: segmento.color,
              }}
            >
              {formatearPorcentajeDistribucion(
                segmento.porcentaje,
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ==========================================
// DONA ANIMADA
// ==========================================

function DonaAnimada({
  datos,
  titulo,
  porcentajeCentral,
  etiquetaCentral,
  retraso,
}) {
  const [activo, setActivo] = useState(null)

  const [seleccionado, setSeleccionado] =
    useState(null)

  const id = useId().replaceAll(':', '')

  const progreso = useAnimacionDashboard({
    duracion: 900,
    retraso,
  })

  const indiceActual = activo ?? seleccionado

  const segmentoActual =
    datos[indiceActual] ?? null

  function seleccionar(indice) {
    setSeleccionado((anterior) =>
      anterior === indice
        ? null
        : indice,
    )

    setActivo(null)
  }

  function manejarTeclado(evento) {
    if (evento.key === 'Escape') {
      setActivo(null)

      setSeleccionado(null)
    }
  }

  return (
    <div
      role="group"
      aria-label={titulo}
      onKeyDown={manejarTeclado}
      className="flex min-w-0 flex-col gap-3"
    >
      {/* Gráfica */}

      <div
        className="
          relative mx-auto
          h-48 w-48 max-w-full
          sm:h-50 sm:w-50
        "
      >
        <SegmentosDona
          datos={datos}
          id={id}
          progreso={progreso}
          indiceActual={indiceActual}
          onActivar={setActivo}
          onSeleccionar={seleccionar}
        />

        <CentroDona
          segmento={segmentoActual}
          porcentajeCentral={porcentajeCentral}
          etiquetaCentral={etiquetaCentral}
          progreso={
            segmentoActual ? 1 : progreso
          }
        />
      </div>

      {/* Leyenda */}

      <LeyendaDona
        datos={datos}
        indiceActual={indiceActual}
        seleccionado={seleccionado}
        onActivar={setActivo}
        onSeleccionar={seleccionar}
      />
    </div>
  )
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function DashboardDona({
  segmentos = [],
  porcentajeCentral,
  etiquetaCentral,
  titulo,
  retraso = 0,
}) {
  const datos = construirSegmentos(segmentos)

  if (!datos.length) {
    return <DonaVacia />
  }

  return (
    <DonaAnimada
      datos={datos}
      titulo={titulo}
      porcentajeCentral={porcentajeCentral}
      etiquetaCentral={etiquetaCentral}
      retraso={retraso}
    />
  )
}
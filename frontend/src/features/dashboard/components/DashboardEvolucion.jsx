import {
  useId,
  useState,
} from 'react'

import {
  ChartNoAxesCombined,
  ChartSpline,
  ChevronDown,
  Trophy,
  CalendarDays,
  TrendingDown,
  Info,
  Minus,
} from 'lucide-react'

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  formatMontoCaja,
  formatFechaCaja,
} from '../../caja/utils/cajaFormatters'

import {
  obtenerIndicadoresEvolucion,
  obtenerIndicadorInicial,
  prepararEvolucion,
  tieneDatosEvolucion,
  tieneComparacion,
  formatearMontoCompacto,
} from '../utils/dashboardGraficas'

import {
  COLORES_EVOLUCION,
  ETIQUETAS_EXTREMOS,
  obtenerExtremosEvolucion,
  obtenerEscalaEvolucion,
  obtenerEstiloGrafica,
  obtenerColorResultado,
} from '../utils/dashboardExtremos'

import DashboardEvolucionTooltip from './DashboardEvolucionTooltip'

function SelectorIndicador({
  indicadores,
  valor,
  onChange,
}) {
  return (
    <div className="relative w-full sm:w-auto">
      <select
        aria-label="Indicador de evolución financiera"
        value={valor}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="
          w-full appearance-none
          rounded-xl border border-slate-200
          bg-slate-50 py-2.5 pr-10 pl-4
          text-sm font-medium text-slate-800
          transition-colors
          hover:border-indigo-300
          focus:border-indigo-500
          focus:ring-2 focus:ring-indigo-100
          focus:outline-none
          sm:min-w-52
        "
      >
        {indicadores.map((item) => (
          <option
            key={item.clave}
            value={item.clave}
          >
            {item.nombre}
          </option>
        ))}
      </select>

      <ChevronDown
        size={16}
        aria-hidden="true"
        className="
          pointer-events-none absolute
          top-1/2 right-3
          -translate-y-1/2 text-slate-500
        "
      />
    </div>
  )
}

function ElementoLeyenda({
  texto,
  color,
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />

      <span className="text-sm font-medium text-slate-700">
        {texto}
      </span>
    </div>
  )
}

function LeyendaEvolucion({
  estilo,
  comparar,
}) {
  return (
    <div
      className="
        flex flex-wrap items-center
        gap-x-5 gap-y-2
      "
    >
      {estilo.bicolor ? (
        <>
          <ElementoLeyenda
            texto="Resultado positivo"
            color={COLORES_EVOLUCION.positivo}
          />

          <ElementoLeyenda
            texto="Resultado negativo"
            color={COLORES_EVOLUCION.negativo}
          />
        </>
      ) : (
        <ElementoLeyenda
          texto="Periodo actual"
          color={estilo.color}
        />
      )}

      {comparar && (
        <div className="flex items-center gap-2">
          <span
            className="
              w-5 border-t-2
              border-dashed border-slate-400
            "
          />

          <span className="text-sm text-slate-500">
            Periodo anterior
          </span>
        </div>
      )}
    </div>
  )
}

function EvolucionVacia() {
  return (
    <div
      className="
        flex min-h-64 flex-col
        items-center justify-center
        rounded-2xl border border-dashed
        border-slate-200 bg-slate-50/60
        px-5 text-center
      "
    >
      <div
        className="
          mb-4 flex h-14 w-14
          items-center justify-center
          rounded-2xl bg-indigo-50
          text-indigo-600
        "
      >
        <ChartSpline size={28} />
      </div>

      <h3 className="font-semibold text-slate-800">
        Sin información para graficar
      </h3>

      <p className="mt-2 max-w-sm text-sm text-slate-500">
        No hay datos disponibles para el indicador
        y periodo seleccionados.
      </p>
    </div>
  )
}

const ESTILOS_DESTACADOS = {
  positivo: {
    contenedor: `
      border-emerald-100
      bg-linear-to-r
      from-emerald-50 to-teal-50/40
    `,
    icono: 'bg-emerald-100 text-emerald-700',
    monto: 'text-emerald-700',
    componente: Trophy,
  },

  negativo: {
    contenedor: `
      border-red-100
      bg-linear-to-r
      from-red-50 to-rose-50/40
    `,
    icono: 'bg-red-100 text-red-600',
    monto: 'text-red-600',
    componente: TrendingDown,
  },

  neutral: {
    contenedor: `
      border-slate-200
      bg-slate-50
    `,
    icono: 'bg-slate-200 text-slate-600',
    monto: 'text-slate-800',
    componente: CalendarDays,
  },

  estable: {
    contenedor: `
      border-indigo-100
      bg-indigo-50/60
    `,
    icono: 'bg-indigo-100 text-indigo-700',
    monto: 'text-indigo-700',
    componente: Minus,
  },
}

function TarjetaExtremo({
  titulo,
  registro,
  tipo,
  descripcion,
}) {
  if (!registro) {
    return null
  }

  const estilo =
    ESTILOS_DESTACADOS[tipo] ??
    ESTILOS_DESTACADOS.neutral

  const Icono = estilo.componente

  return (
    <div
      className={`
        flex min-w-0 flex-col gap-3
        rounded-2xl border p-4
        transition-all duration-200
        hover:shadow-sm
        motion-reduce:transition-none
        sm:flex-row sm:items-center
        sm:justify-between
        ${estilo.contenedor}
      `}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl
            ${estilo.icono}
          `}
        >
          <Icono size={22} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-800">
            {titulo}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {descripcion ??
              formatFechaCaja(registro.fechaActual)}
          </p>
        </div>
      </div>

      <p
        className={`
          pl-14 text-lg font-bold
          tracking-tight tabular-nums
          sm:pl-0 sm:text-right
          ${estilo.monto}
        `}
      >
        {formatMontoCaja(registro.actual)}
      </p>
    </div>
  )
}

function DestacadosEvolucion({
  datos,
  indicador,
}) {
  const extremos = obtenerExtremosEvolucion(datos)

  const etiquetas = ETIQUETAS_EXTREMOS[indicador]

  if (!extremos.cantidad || !etiquetas) {
    return null
  }

  const { mayor, menor, iguales, cantidad } = extremos

  const esGasto = indicador === 'gastos'

  const esResultado =
    indicador === 'resultadoOperativo'

  if (cantidad === 1) {
    return (
      <TarjetaExtremo
        titulo="Resultado del día"
        registro={mayor}
        tipo={
          esResultado && mayor.actual < 0
            ? 'negativo'
            : 'neutral'
        }
      />
    )
  }

  if (iguales) {
    return (
      <TarjetaExtremo
        titulo="Valor diario constante"
        registro={mayor}
        descripcion={`Mismo valor durante ${cantidad} días`}
        tipo={
          esResultado && mayor.actual < 0
            ? 'negativo'
            : 'estable'
        }
      />
    )
  }

  let tipoMayor = 'neutral'
  let tipoMenor = 'neutral'

  if (esGasto) {
    tipoMayor = 'negativo'
    tipoMenor = 'neutral'
  } else {
    if (mayor.actual > 0) {
      tipoMayor = 'positivo'
    }

    if (esResultado && mayor.actual < 0) {
      tipoMayor = 'negativo'
    }

    if (esResultado && menor.actual < 0) {
      tipoMenor = 'negativo'
    }
  }

  return (
    <div
      className="
        grid min-w-0 grid-cols-1
        gap-3 xl:grid-cols-2
      "
    >
      <TarjetaExtremo
        titulo={etiquetas.mayor}
        registro={mayor}
        tipo={tipoMayor}
      />

      <TarjetaExtremo
        titulo={etiquetas.menor}
        registro={menor}
        tipo={tipoMenor}
      />
    </div>
  )
}

function GradientesEvolucion({
  id,
  estilo,
}) {
  const {
    positivo,
    negativo,
  } = COLORES_EVOLUCION

  const punto = `${estilo.equilibrio * 100}%`

  return (
    <defs>
      {estilo.bicolor ? (
        <>
          <linearGradient
            id={`linea-${id}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor={positivo}
            />

            <stop
              offset={punto}
              stopColor={positivo}
            />

            <stop
              offset={punto}
              stopColor={negativo}
            />

            <stop
              offset="100%"
              stopColor={negativo}
            />
          </linearGradient>

          <linearGradient
            id={`area-${id}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor={positivo}
              stopOpacity={0.32}
            />

            <stop
              offset={punto}
              stopColor={positivo}
              stopOpacity={0.04}
            />

            <stop
              offset={punto}
              stopColor={negativo}
              stopOpacity={0.04}
            />

            <stop
              offset="100%"
              stopColor={negativo}
              stopOpacity={0.3}
            />
          </linearGradient>
        </>
      ) : (
        <linearGradient
          id={`area-${id}`}
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="0%"
            stopColor={estilo.color}
            stopOpacity={
              estilo.equilibrio === 0
                ? 0.03
                : 0.28
            }
          />

          <stop
            offset="100%"
            stopColor={estilo.color}
            stopOpacity={
              estilo.equilibrio === 0
                ? 0.28
                : 0.02
            }
          />
        </linearGradient>
      )}
    </defs>
  )
}

function PuntoActivo({
  cx,
  cy,
  payload,
  indicador,
  color,
}) {
  if (
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  ) {
    return null
  }

  const colorPunto =
    indicador === 'resultadoOperativo'
      ? obtenerColorResultado(payload?.actual)
      : color

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={11}
        fill={colorPunto}
        opacity={0.15}
      />

      <circle
        cx={cx}
        cy={cy}
        r={6}
        fill={colorPunto}
        stroke="#ffffff"
        strokeWidth={3}
      />
    </g>
  )
}

function GraficaEvolucion({
  datos,
  configuracion,
  comparar,
  estilo,
}) {
  const reactId = useId()

  const id = `evolucion-${reactId.replaceAll(':', '')}`

  const { clave, nombre } = configuracion

  const escala = obtenerEscalaEvolucion(datos)

  const reducirMovimiento =
    typeof window !== 'undefined' &&
    window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    )?.matches

  const puntosActuales = datos.filter(
    (item) => Number.isFinite(item.actual),
  ).length

  const puntosAnteriores = datos.filter(
    (item) => Number.isFinite(item.anterior),
  ).length

  const colorLinea = estilo.bicolor
    ? `url(#linea-${id})`
    : estilo.color

  return (
    <div
      className="
        h-64 w-full min-w-0
        sm:h-72 lg:h-80
      "
      role="group"
      aria-label={`Gráfica de evolución de ${nombre}`}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
      >
        <ComposedChart
          data={datos}
          margin={{
            top: 15,
            right: 15,
            left: 0,
            bottom: 10,
          }}
        >
          <GradientesEvolucion
            id={id}
            estilo={estilo}
          />

          <CartesianGrid
            vertical={false}
            stroke="#e2e8f0"
            strokeDasharray="4 5"
          />

          <XAxis
            dataKey="dia"
            axisLine={false}
            tickLine={false}
            tickMargin={12}
            minTickGap={24}
            interval="preserveStartEnd"
            tick={{
              fill: '#64748b',
              fontSize: 12,
            }}
            tickFormatter={(dia) => `D${dia}`}
          />

          <YAxis
            width={76}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            tickCount={6}
            tickFormatter={formatearMontoCompacto}
            domain={[
              escala.minimo,
              escala.maximo,
            ]}
            tick={{
              fill: '#64748b',
              fontSize: 11,
            }}
          />

          <Tooltip
            cursor={{
              stroke: '#94a3b8',
              strokeWidth: 1,
              strokeDasharray: '5 5',
            }}
            animationDuration={150}
            isAnimationActive={!reducirMovimiento}
            content={(props) => {
              const registro =
                props.payload?.[0]?.payload

              const color =
                clave === 'resultadoOperativo'
                  ? obtenerColorResultado(
                    registro?.actual,
                  )
                  : estilo.color

              return (
                <DashboardEvolucionTooltip
                  {...props}
                  indicador={clave}
                  color={color}
                  nombre={nombre}
                />
              )
            }}
          />

          {escala.tieneNegativos && (
            <ReferenceLine
              y={0}
              stroke="#64748b"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          )}

          {comparar && (
            <Line
              type="monotone"
              dataKey="anterior"
              name="Periodo anterior"
              stroke={COLORES_EVOLUCION.anterior}
              strokeWidth={2}
              strokeDasharray="6 5"
              dot={
                puntosAnteriores === 1
                  ? { r: 4 }
                  : false
              }
              activeDot={{
                r: 5,
                fill: '#94a3b8',
                stroke: '#ffffff',
                strokeWidth: 2,
              }}
              connectNulls={false}
              isAnimationActive={!reducirMovimiento}
              animationDuration={700}
              animationEasing="ease-out"
            />
          )}

          <Area
            type="monotone"
            dataKey="actual"
            name="Periodo actual"
            stroke={colorLinea}
            strokeWidth={3}
            fill={`url(#area-${id})`}
            fillOpacity={1}
            baseValue={0}
            connectNulls={false}
            dot={
              puntosActuales === 1
                ? {
                  r: 5,
                  fill: estilo.color,
                  stroke: '#ffffff',
                  strokeWidth: 2,
                }
                : false
            }
            activeDot={
              <PuntoActivo
                indicador={clave}
                color={estilo.color}
              />
            }
            isAnimationActive={!reducirMovimiento}
            animationDuration={850}
            animationEasing="ease-out"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function DashboardEvolucion({
  evolucion,
  admin = false,
}) {
  const [seleccion, setSeleccion] = useState(
    () => obtenerIndicadorInicial(admin),
  )

  const indicadores =
    obtenerIndicadoresEvolucion(admin)

  const configuracion =
    indicadores.find(
      (item) => item.clave === seleccion,
    ) ?? indicadores[0]

  const indicador = configuracion.clave

  const datos = prepararEvolucion(
    evolucion,
    indicador,
    admin,
  )

  const hayDatos = tieneDatosEvolucion(datos)

  const comparar = tieneComparacion(datos)

  const estilo = obtenerEstiloGrafica(
    datos,
    indicador,
    configuracion.color,
  )

  const periodosDistintos =
    comparar &&
    Array.isArray(evolucion?.actual) &&
    Array.isArray(evolucion?.anterior) &&
    evolucion.actual.length !==
    evolucion.anterior.length

  return (
    <section
      aria-label="Evolución financiera"
      className="
        min-w-0 overflow-hidden
        rounded-2xl border border-slate-200
        bg-white p-4 shadow-sm
        sm:p-5
      "
    >
      <div
        className="
          mb-5 flex flex-col gap-4
          lg:flex-row lg:items-center
          lg:justify-between
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl bg-indigo-50
              text-indigo-700
            "
          >
            <ChartNoAxesCombined size={23} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Evolución financiera
            </h2>

            <p className="mt-0.5 text-sm text-slate-500">
              Comportamiento diario durante el periodo.
            </p>
          </div>
        </div>

        <SelectorIndicador
          indicadores={indicadores}
          valor={indicador}
          onChange={setSeleccion}
        />
      </div>

      {hayDatos ? (
        <>
          <div className="mb-4">
            <LeyendaEvolucion
              estilo={estilo}
              comparar={comparar}
            />
          </div>

          <GraficaEvolucion
            key={indicador}
            datos={datos}
            configuracion={configuracion}
            comparar={comparar}
            estilo={estilo}
          />

          <p className="mt-1 text-center text-xs text-slate-400">
            Días del periodo seleccionado
          </p>

          {periodosDistintos && (
            <div
              className="
                mt-4 flex items-start gap-2
                rounded-xl bg-blue-50
                px-4 py-3 text-xs text-blue-700
              "
            >
              <Info
                size={16}
                className="mt-0.5 shrink-0"
              />

              <p>
                Los periodos tienen diferente duración.
                La comparación se realiza por posición
                del día dentro de cada periodo.
              </p>
            </div>
          )}

          <div className="mt-4">
            <DestacadosEvolucion
              datos={datos}
              indicador={indicador}
            />
          </div>
        </>
      ) : (
        <EvolucionVacia />
      )}
    </section>
  )
}
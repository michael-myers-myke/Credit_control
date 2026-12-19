import {
    CalendarDays,
    Route,
    CalendarCheck
} from 'lucide-react'

import { Button, Card } from '../../../components/ui'

import {
    obtenerFechaColombia
} from '../utils/cajaConfig'


export const CajaFilters = ({
    rutas = [],
    rutaId,
    fecha,
    onRutaChange,
    onFechaChange,
    loading = false
}) => {

    const hoy = obtenerFechaColombia()

    const inputClass = `
        w-full
        min-h-11
        px-3 py-2
        rounded-control
        border border-border
        bg-surface
        text-sm text-text
        transition-colors
        focus:outline-none
        focus:ring-2
        focus:ring-primary/20
        focus:border-primary
        disabled:opacity-50
        disabled:cursor-not-allowed
    `

    return (

        <Card>

            <div className="
                grid grid-cols-1
                sm:grid-cols-2
                lg:grid-cols-[1fr_1fr_auto]
                gap-4
                items-end
            ">

                {/* Selector de ruta */}

                <div className="space-y-2 min-w-0">

                    <label
                        htmlFor="caja-ruta"
                        className="
                            flex items-center gap-2
                            text-sm font-medium text-text
                        "
                    >

                        <Route
                            size={16}
                            className="text-muted"
                            aria-hidden="true"
                        />

                        Ruta

                    </label>

                    <select
                        id="caja-ruta"
                        className={inputClass}
                        value={rutaId ?? ''}
                        disabled={loading || !rutas.length}
                        onChange={e =>
                            onRutaChange(
                                e.target.value
                                    ? Number(e.target.value)
                                    : null
                            )
                        }
                    >

                        <option value="" disabled>

                            {loading
                                ? 'Cargando rutas...'
                                : rutas.length
                                    ? 'Selecciona una ruta'
                                    : 'Sin rutas disponibles'
                            }

                        </option>

                        {rutas.map(ruta => (

                            <option
                                key={ruta.id}
                                value={ruta.id}
                            >

                                {ruta.nombre}

                            </option>

                        ))}

                    </select>

                </div>


                {/* Selector de fecha */}

                <div className="space-y-2 min-w-0">

                    <label
                        htmlFor="caja-fecha"
                        className="
                            flex items-center gap-2
                            text-sm font-medium text-text
                        "
                    >

                        <CalendarDays
                            size={16}
                            className="text-muted"
                            aria-hidden="true"
                        />

                        Fecha de consulta

                    </label>

                    <input
                        id="caja-fecha"
                        type="date"
                        className={inputClass}
                        value={fecha}
                        max={hoy}
                        required
                        disabled={loading}
                        onChange={e =>
                            onFechaChange(e.target.value)
                        }
                    />

                </div>


                {/* Regresar al día actual */}

                <Button
                    variant="secondary"
                    className="w-full lg:w-auto"
                    disabled={loading || fecha === hoy}
                    onClick={() => onFechaChange(hoy)}
                >

                    <CalendarCheck
                        size={18}
                        aria-hidden="true"
                    />

                    Hoy

                </Button>

            </div>

        </Card>

    )

}
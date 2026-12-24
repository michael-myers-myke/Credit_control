import { Search, RotateCcw } from 'lucide-react'

import { Button } from '../../../components/ui'


const controlClass = `
    w-full h-10 px-3
    rounded-control
    border border-border
    bg-surface text-sm text-text
    focus:outline-none
    focus:ring-2 focus:ring-primary/20
`


export const PagosFilters = ({
    activeTab,
    filters,
    onResetPage
}) => {

    const change = (setter, value) => {

        setter(value)
        onResetPage()

    }


    return (

        <div className="
            grid grid-cols-1
            sm:grid-cols-2 xl:grid-cols-5
            items-end gap-3 p-4
        ">

            {activeTab === 'pendientes' && (
                <div role="group" aria-label="Vencimiento de cuotas"
                    className="col-span-full flex flex-wrap gap-2">
                    {[
                        ['all', 'Todas'], ['hoy', 'Hoy'],
                        ['mora', 'En mora'], ['proximas', 'Próximas']
                    ].map(([value, label]) => (
                        <button key={value} type="button"
                            aria-pressed={filters.status === value && !filters.date}
                            onClick={() => {
                                filters.setDate('')
                                change(filters.setStatus, value)
                            }}
                            className="rounded-full border border-border px-3 py-2 text-sm
                                font-medium text-muted hover:border-primary
                                aria-pressed:bg-primary aria-pressed:text-white">
                            {label}
                        </button>
                    ))}
                </div>
            )}

            <div>

                <label
                    htmlFor="pagos-search"
                    className="block mb-1 text-xs text-muted"
                >
                    Buscar
                </label>

                <div className="relative">

                    <Search
                        size={17}
                        className="
                            absolute left-3 top-3
                            text-muted
                        "
                        aria-hidden="true"
                    />

                    <input
                        id="pagos-search"
                        type="search"
                        placeholder="Cliente, documento o ID"
                        value={filters.search}
                        onChange={event => change(
                            filters.setSearch,
                            event.target.value
                        )}
                        className={`${controlClass} pl-9`}
                    />

                </div>

            </div>


            <div>

                <label
                    htmlFor="pagos-route"
                    className="block mb-1 text-xs text-muted"
                >
                    Ruta
                </label>

                <select
                    id="pagos-route"
                    value={filters.route}
                    className={controlClass}
                    onChange={event => change(
                        filters.setRoute,
                        event.target.value
                    )}
                >

                    {filters.routeOptions.map(option => (

                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>

                    ))}

                </select>

            </div>


            {activeTab === 'pendientes' ? (

                <div>

                    <label
                        htmlFor="pagos-status"
                        className="block mb-1 text-xs text-muted"
                    >
                        Estado
                    </label>

                    <select
                        id="pagos-status"
                        value={filters.status}
                        className={controlClass}
                        onChange={event => {
                            const value = event.target.value
                            if (['hoy', 'proximas'].includes(value)) filters.setDate('')
                            change(filters.setStatus, value)
                        }}
                    >

                        <option value="all">
                            Todos los estados
                        </option>

                        <option value="hoy">Vencen hoy</option>
                        <option value="proximas">Próximas</option>
                        <option value="pendiente">
                            Pendiente
                        </option>

                        <option value="mora">
                            En mora
                        </option>

                    </select>

                </div>

            ) : (

                <div>

                    <label
                        htmlFor="pagos-method"
                        className="block mb-1 text-xs text-muted"
                    >
                        Método
                    </label>

                    <select
                        id="pagos-method"
                        value={filters.method}
                        className={controlClass}
                        onChange={event => change(
                            filters.setMethod,
                            event.target.value
                        )}
                    >

                        <option value="all">
                            Todos los métodos
                        </option>

                        <option value="efectivo">
                            Efectivo
                        </option>

                        <option value="transferencia">
                            Transferencia
                        </option>

                        <option value="otro">
                            Otro
                        </option>

                    </select>

                </div>

            )}


            <div>

                <label
                    htmlFor="pagos-date"
                    className="block mb-1 text-xs text-muted"
                >

                    {activeTab === 'pendientes'
                        ? 'Vencimiento'
                        : 'Fecha de pago'
                    }

                </label>

                <input
                    id="pagos-date"
                    type="date"
                    value={filters.date}
                    className={controlClass}
                    onChange={event => {
                        if (['hoy', 'proximas'].includes(filters.status)) filters.setStatus('all')
                        change(filters.setDate, event.target.value)
                    }}
                />

            </div>


            <Button
                variant="secondary"
                disabled={!filters.hasFilters}
                onClick={() => {

                    filters.clearFilters()
                    onResetPage()

                }}
            >

                <RotateCcw size={16}/>

                Limpiar filtros

            </Button>

        </div>

    )

}
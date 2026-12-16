
import { useState, useId } from 'react'

import {
    RotateCcw,
    SlidersHorizontal,
    ChevronDown,
    ChevronUp,
    X
} from 'lucide-react'

import {
    Button,
    SearchInput,
    Select,
    Input
} from '../../../components/ui'


const statusOptions = [
    { value: 'all', label: 'Todos los estados' },
    { value: 'activo', label: 'Activos' },
    { value: 'mora', label: 'En mora' },
    { value: 'pagado', label: 'Pagados' },
    { value: 'cancelado', label: 'Cancelados' }
]


export const CreditosFilters = ({

    search,
    onSearchChange,

    route,
    onRouteChange,
    routeOptions = [],

    status,
    onStatusChange,

    date,
    onDateChange,

    onClear

}) => {

    // 1. Controlar la visibilidad de los filtros avanzados

    const [showFilters, setShowFilters] = useState(false)

    const filtersId = useId()


    // 2. Identificar filtros activos

    const hasSearch = Boolean(search?.trim())

    const hasRoute = Boolean(route && route !== 'all')

    const hasStatus = Boolean(status && status !== 'all')

    const hasDate = Boolean(date)

    const advancedFiltersCount =
        Number(hasStatus) + Number(hasDate)

    const hasActiveFilters =
        hasSearch || hasRoute || hasStatus || hasDate


    // 3. Obtener etiquetas de los filtros

    const selectedRouteLabel = routeOptions.find(
        option => String(option.value) === String(route)
    )?.label ?? 'Ruta seleccionada'

    const selectedStatusLabel = statusOptions.find(
        option => option.value === status
    )?.label ?? status

    const formattedDate = hasDate
        ? date.split('-').reverse().join('/')
        : ''


    // 4. Configurar etiquetas de filtros activos

    const activeFilters = [

        {
            key: 'search',
            active: hasSearch,
            label: `Búsqueda: ${search}`,
            onRemove: () => onSearchChange('')
        },

        {
            key: 'route',
            active: hasRoute,
            label: selectedRouteLabel,
            onRemove: () => onRouteChange('all')
        },

        {
            key: 'status',
            active: hasStatus,
            label: selectedStatusLabel,
            onRemove: () => onStatusChange('all')
        },

        {
            key: 'date',
            active: hasDate,
            label: `Fecha: ${formattedDate}`,
            onRemove: () => onDateChange('')
        }

    ].filter(filter => filter.active)


    return (

        <div className="space-y-3">

            {/* 5. Filtros principales */}

            <div className="
                grid grid-cols-1
                sm:grid-cols-2
                lg:grid-cols-12
                items-end gap-3
            ">

                {/* Buscador */}

                <div className="
                    min-w-0
                    sm:col-span-2
                    lg:col-span-6
                ">

                    <p className="
                        mb-1.5 text-sm
                        font-medium text-text
                    ">
                        Buscar
                    </p>

                    <SearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Cliente, documento o ID..."
                    />

                </div>


                {/* Filtro de ruta */}

                <div className="min-w-0 lg:col-span-4">

                    <Select
                        label="Ruta"
                        value={route}
                        onChange={onRouteChange}
                        options={routeOptions}
                    />

                </div>


                {/* Botón de filtros avanzados */}

                <div className="lg:col-span-2">

                    <Button
                        type="button"
                        variant="secondary"
                        className="w-full whitespace-nowrap"
                        onClick={() => setShowFilters(
                            previous => !previous
                        )}
                        aria-expanded={showFilters}
                        aria-controls={filtersId}
                    >

                        <SlidersHorizontal size={16} />

                        <span>Filtros</span>

                        {advancedFiltersCount > 0 && (

                            <span className="
                                flex size-5 shrink-0
                                items-center justify-center
                                rounded-full
                                bg-primary text-white
                                text-xs font-medium
                            ">

                                {advancedFiltersCount}

                            </span>

                        )}

                        {showFilters ? (

                            <ChevronUp size={15} />

                        ) : (

                            <ChevronDown size={15} />

                        )}

                    </Button>

                </div>

            </div>


            {/* 6. Panel de filtros avanzados */}

            <div
                id={filtersId}
                hidden={!showFilters}
            >

                {showFilters && (

                    <div className="
                        grid grid-cols-1
                        sm:grid-cols-2
                        gap-3 p-3
                        rounded-control
                        border border-border
                        bg-background
                    ">

                        {/* Estado */}

                        <Select
                            label="Estado"
                            value={status}
                            onChange={onStatusChange}
                            options={statusOptions}
                        />


                        {/* Fecha */}

                        <Input
                            type="date"
                            label="Fecha de desembolso"
                            value={date}
                            onChange={event =>
                                onDateChange(event.target.value)
                            }
                        />

                    </div>

                )}

            </div>


            {/* 7. Filtros activos */}

            {hasActiveFilters && (

                <div className="
                    flex flex-wrap items-center
                    justify-between gap-2
                ">

                    <div className="
                        flex min-w-0 flex-wrap
                        items-center gap-2
                    ">

                        <span className="text-xs text-muted">

                            Filtros aplicados:

                        </span>

                        {activeFilters.map(filter => (

                            <button
                                key={filter.key}
                                type="button"
                                onClick={filter.onRemove}
                                aria-label={`Quitar filtro: ${filter.label}`}
                                className="
                                    inline-flex min-w-0
                                    max-w-full items-center gap-1.5
                                    rounded-full
                                    bg-primary/10 text-primary
                                    px-2.5 py-1
                                    text-xs font-medium
                                    hover:bg-primary/20
                                    transition-colors
                                    focus-visible:outline-2
                                    focus-visible:outline-primary
                                "
                            >

                                <span className="truncate">

                                    {filter.label}

                                </span>

                                <X
                                    size={13}
                                    className="shrink-0"
                                    aria-hidden="true"
                                />

                            </button>

                        ))}

                    </div>


                    {/* Limpiar todos los filtros */}

                    <button
                        type="button"
                        onClick={onClear}
                        className="
                            inline-flex items-center gap-1.5
                            rounded-control
                            px-2 py-1
                            text-xs font-medium text-muted
                            hover:text-primary
                            hover:bg-primary/5
                            transition-colors
                            focus-visible:outline-2
                            focus-visible:outline-primary
                        "
                    >

                        <RotateCcw size={14} />

                        Limpiar filtros

                    </button>

                </div>

            )}

        </div>

    )

}

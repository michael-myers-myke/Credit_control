
import { useState, useMemo } from 'react'

import { obtenerEstadoCredito } from
    '../utils/creditoFormatters'


const normalizarTexto = valor => {

    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

}


export const useCreditosFilters = (creditos = []) => {

    const [search, setSearch] = useState('')
    const [route, setRoute] = useState('all')
    const [status, setStatus] = useState('all')
    const [date, setDate] = useState('')


    // Obtener rutas disponibles
    const routeOptions = useMemo(() => {

        const rutas = new Map()

        creditos.forEach(credito => {

            if (credito.ruta_id == null) return

            const key = String(credito.ruta_id)

            if (!rutas.has(key)) {

                rutas.set(key, {

                    value: key,

                    label: credito.ciudad
                        ? `${credito.ruta} (${credito.ciudad})`
                        : credito.ruta

                })

            }

        })

        const options = Array.from(rutas.values())

        options.sort((a, b) =>
            a.label.localeCompare(b.label, 'es')
        )

        return [
            {
                value: 'all',
                label: 'Todas las rutas'
            },
            ...options
        ]

    }, [creditos])


    // Aplicar filtros
    const filteredCreditos = useMemo(() => {

        const searchTerm = normalizarTexto(search)

        return creditos.filter(credito => {

            const matchesSearch = [
                credito.id,
                credito.cliente,
                credito.documento
            ].some(valor =>
                normalizarTexto(valor).includes(searchTerm)
            )

            const matchesRoute =
                route === 'all' ||
                String(credito.ruta_id) === route

            const matchesStatus =
                status === 'all' ||
                obtenerEstadoCredito(credito) === status

            const matchesDate =
                date === '' ||
                credito.fecha_desembolso === date

            return (
                matchesSearch &&
                matchesRoute &&
                matchesStatus &&
                matchesDate
            )

        })

    }, [creditos, search, route, status, date])


    // Identificar filtros activos
    const hasFilters =
        search.trim() !== '' ||
        route !== 'all' ||
        status !== 'all' ||
        date !== ''


    // Limpiar filtros
    const clearFilters = () => {

        setSearch('')
        setRoute('all')
        setStatus('all')
        setDate('')

    }


    return {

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

    }

}


import { useState, useMemo } from 'react'


// Normalizar texto para las búsquedas
const normalizarTexto = valor => {

    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

}


export const useRutasFilters = (rutas = []) => {

    const [search, setSearch] = useState('')

    const [city, setCity] = useState('all')

    const [status, setStatus] = useState('all')


    // Obtener las ciudades presentes en las rutas
    const cityOptions = useMemo(() => {

        const ciudades = new Map()

        rutas.forEach(ruta => {

            if (ruta.id_ciudad == null) return

            const key = String(ruta.id_ciudad)

            if (!ciudades.has(key)) {

                ciudades.set(key, {
                    value: key,
                    label: ruta.pais
                        ? `${ruta.ciudad} (${ruta.pais})`
                        : ruta.ciudad
                })

            }

        })

        const options = Array.from(ciudades.values())

        options.sort((a, b) =>
            a.label.localeCompare(b.label, 'es')
        )

        return [
            {
                value: 'all',
                label: 'Todas las ciudades'
            },
            ...options
        ]

    }, [rutas])


    // Aplicar filtros
    const filteredRutas = useMemo(() => {

        const searchTerm = normalizarTexto(search)

        return rutas.filter(ruta => {

            // Buscar por nombre, ciudad o cobrador
            const matchesSearch = [
                ruta.nombre,
                ruta.ciudad,
                ruta.cobrador
            ].some(valor =>
                normalizarTexto(valor).includes(searchTerm)
            )


            // Filtrar por ciudad
            const matchesCity =
                city === 'all' ||
                String(ruta.id_ciudad) === city


            // Filtrar por estado
            const matchesStatus =
                status === 'all' ||
                (
                    status === 'active' &&
                    ruta.activa === true
                ) ||
                (
                    status === 'inactive' &&
                    ruta.activa === false
                )


            return (
                matchesSearch &&
                matchesCity &&
                matchesStatus
            )

        })

    }, [rutas, search, city, status])


    // Restablecer filtros
    const clearFilters = () => {

        setSearch('')
        setCity('all')
        setStatus('all')

    }


    return {

        search,
        setSearch,

        city,
        setCity,

        status,
        setStatus,

        cityOptions,
        filteredRutas,

        clearFilters

    }

}

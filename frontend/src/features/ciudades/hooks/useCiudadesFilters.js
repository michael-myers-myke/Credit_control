
import { useState, useMemo } from 'react'


export const useCiudadesFilters = (ciudades = []) => {

    const [search, setSearch] = useState('')

    const [country, setCountry] = useState('all')


    // Obtener las opciones de países
    const countryOptions = useMemo(() => {

        const paises = new Map()

        ciudades.forEach(ciudad => {

            const nombrePais = ciudad.pais.trim()

            const key = nombrePais.toLowerCase()

            if (!paises.has(key)) {
                paises.set(key, nombrePais)
            }

        })

        const options = Array.from(
            paises,
            ([key, nombre]) => ({
                value: `country:${key}`,
                label: nombre
            })
        )

        options.sort((a, b) =>
            a.label.localeCompare(b.label, 'es')
        )

        return [
            {
                value: 'all',
                label: 'Todos los países'
            },
            ...options
        ]

    }, [ciudades])


    // Filtrar ciudades
    const filteredCiudades = useMemo(() => {

        const searchTerm = search.trim().toLowerCase()

        return ciudades.filter(ciudad => {

            const matchesSearch =
                ciudad.nombre
                    .toLowerCase()
                    .includes(searchTerm)

            const matchesCountry =
                country === 'all' ||
                `country:${ciudad.pais.trim().toLowerCase()}` === country

            return matchesSearch && matchesCountry

        })

    }, [ciudades, search, country])


    // Restablecer filtros
    const clearFilters = () => {

        setSearch('')
        setCountry('all')

    }


    return {

        search,
        setSearch,
        country,
        setCountry,
        countryOptions,
        filteredCiudades,
        clearFilters

    }

}

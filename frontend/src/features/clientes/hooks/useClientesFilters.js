
import { useState, useMemo } from 'react'


// Normalizar texto para las búsquedas
const normalizarTexto = valor => {

    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

}


export const useClientesFilters = (clientes = []) => {

    const [search, setSearch] = useState('')

    const [route, setRoute] = useState('all')

    const [status, setStatus] = useState('all')


    // Obtener las rutas presentes en el listado
    const routeOptions = useMemo(() => {

        const rutas = new Map()

        clientes.forEach(cliente => {

            if (cliente.ruta_id == null) return

            const key = String(cliente.ruta_id)

            if (!rutas.has(key)) {

                rutas.set(key, {

                    value: key,

                    label: cliente.ciudad
                        ? `${cliente.ruta} (${cliente.ciudad})`
                        : cliente.ruta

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

    }, [clientes])


    // Aplicar filtros
    const filteredClientes = useMemo(() => {

        const searchTerm = normalizarTexto(search)

        return clientes.filter(cliente => {

            // Buscar por nombre, documento o teléfono
            const matchesSearch = [
                cliente.nombre,
                cliente.documento,
                cliente.telefono
            ].some(valor =>
                normalizarTexto(valor).includes(searchTerm)
            )


            // Filtrar por ruta
            const matchesRoute =
                route === 'all' ||
                String(cliente.ruta_id) === route


            // Filtrar por estado de la ruta
            const matchesStatus =
                status === 'all' ||
                (
                    status === 'active' &&
                    cliente.ruta_activa === true
                ) ||
                (
                    status === 'inactive' &&
                    cliente.ruta_activa === false
                )


            return (
                matchesSearch &&
                matchesRoute &&
                matchesStatus
            )

        })

    }, [clientes, search, route, status])


    // Restablecer filtros
    const clearFilters = () => {

        setSearch('')
        setRoute('all')
        setStatus('all')

    }


    return {

        search,
        setSearch,

        route,
        setRoute,

        status,
        setStatus,

        routeOptions,
        filteredClientes,

        clearFilters

    }

}

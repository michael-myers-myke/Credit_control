import { useMemo, useState } from 'react'

import {
    obtenerEstadoCuota
} from '../utils/pagoFormatters'


const normalizarTexto = value => {

    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

}


const obtenerFechaColombia = value => {

    if (!value) return ''

    const fecha = new Date(value)

    if (Number.isNaN(fecha.getTime())) return ''

    const partes = new Intl.DateTimeFormat('en-CA', {

        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'

    }).formatToParts(fecha)

    const datos = Object.fromEntries(

        partes.map(({ type, value }) => [type, value])

    )

    return `${datos.year}-${datos.month}-${datos.day}`

}


export const usePagosFilters = (
    registros = [],
    activeTab = 'pendientes'
) => {

    const [search, setSearch] = useState('')
    const [route, setRoute] = useState('all')
    const [status, setStatus] = useState('all')
    const [method, setMethod] = useState('all')
    const [date, setDate] = useState('')


    const routeOptions = useMemo(() => {

        const rutas = new Map()

        registros.forEach(registro => {

            if (registro.ruta_id == null) return

            const key = String(registro.ruta_id)

            if (!rutas.has(key)) {

                rutas.set(key, {

                    value: key,

                    label: registro.ciudad
                        ? `${registro.ruta} (${registro.ciudad})`
                        : registro.ruta

                })

            }

        })

        return [

            {
                value: 'all',
                label: 'Todas las rutas'
            },

            ...Array.from(rutas.values()).sort(

                (a, b) => a.label.localeCompare(b.label, 'es')

            )

        ]

    }, [registros])


    const filteredRegistros = useMemo(() => {

        const term = normalizarTexto(search)

        return registros.filter(registro => {

            const matchesSearch = [

                registro.cliente,
                registro.documento,
                registro.credito_id,
                registro.id,
                registro.cuota_id

            ].some(value =>

                normalizarTexto(value).includes(term)

            )


            const matchesRoute =
                route === 'all' ||
                String(registro.ruta_id) === route


            const matchesStatus =
                activeTab !== 'pendientes' ||
                status === 'all' ||
                (status === 'hoy' && registro.vence_hoy === true) ||
                (status === 'proximas' && registro.vence_hoy === false &&
                    obtenerEstadoCuota(registro) === 'pendiente') ||
                obtenerEstadoCuota(registro) === status


            const matchesMethod =
                activeTab !== 'historial' ||
                method === 'all' ||
                registro.metodo_pago === method


            const fechaRegistro =
                activeTab === 'pendientes'
                    ? registro.fecha_vencimiento
                    : obtenerFechaColombia(registro.fecha_pago)


            const matchesDate =
                date === '' ||
                fechaRegistro === date


            return (

                matchesSearch &&
                matchesRoute &&
                matchesStatus &&
                matchesMethod &&
                matchesDate

            )

        })

    }, [
        registros,
        search,
        route,
        status,
        method,
        date,
        activeTab
    ])


    const hasFilters =

        search.trim() !== '' ||
        route !== 'all' ||
        date !== '' ||
        (
            activeTab === 'pendientes'
                ? status !== 'all'
                : method !== 'all'
        )


    const clearFilters = () => {

        setSearch('')
        setRoute('all')
        setStatus('all')
        setMethod('all')
        setDate('')

    }


    return {

        search,
        setSearch,

        route,
        setRoute,

        status,
        setStatus,

        method,
        setMethod,

        date,
        setDate,

        routeOptions,
        filteredRegistros,
        hasFilters,
        clearFilters

    }

}
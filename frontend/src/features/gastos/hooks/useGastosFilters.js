import { useMemo, useState } from 'react'
const inicial = { busqueda: '', ruta: '', fecha: '', categoria: '', estado: '' }
const normalizar = v => String(v ?? '').trim().toLocaleLowerCase('es-CO')
export const useGastosFilters = gastos => {
    const [filtros, setFiltros] = useState(inicial)
    const filtrados = useMemo(() => gastos.filter(g => {
        const busqueda = normalizar(filtros.busqueda)
        return (!busqueda || [g.descripcion, g.ruta, g.categoria, g.registrado_por, g.id].some(v => normalizar(v).includes(busqueda))) &&
            (!filtros.ruta || String(g.ruta_id) === filtros.ruta) &&
            (!filtros.fecha || g.fecha === filtros.fecha) &&
            (!filtros.categoria || normalizar(g.categoria) === normalizar(filtros.categoria)) &&
            (!filtros.estado || g.estado === filtros.estado)
    }), [gastos, filtros])
    return {
        filtros, filtrados, hasFilters: Object.values(filtros).some(Boolean),
        cambiar: (campo, valor) => setFiltros(prev => ({ ...prev, [campo]: valor })),
        limpiar: () => setFiltros(inicial)
    }
}

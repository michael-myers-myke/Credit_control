import { Search, RotateCcw } from 'lucide-react'
import { Button, Input, Select } from '../../../components/ui'
import { CATEGORIAS_GASTOS } from '../utils/gastoConfig'

export const GastosFilters = ({ filtros, cambiar, limpiar, hasFilters, rutas = [] }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] gap-3 items-end">
        <Input label="Buscar gasto" icon={Search} placeholder="Descripción, ruta..." value={filtros.busqueda}
            onChange={e => cambiar('busqueda', e.target.value)} />
        <Select label="Ruta" value={filtros.ruta} onChange={v => cambiar('ruta', v)}
            options={[{ value: '', label: 'Todas' }, ...rutas.map(r => ({ value: String(r.id), label: r.nombre }))]} />
        <Input label="Fecha" type="date" value={filtros.fecha} onChange={e => cambiar('fecha', e.target.value)} />
        <Select label="Categoría" value={filtros.categoria} onChange={v => cambiar('categoria', v)}
            options={[{ value: '', label: 'Todas' }, ...CATEGORIAS_GASTOS.map(c => ({ value: c, label: c }))]} />
        <Select label="Estado" value={filtros.estado} onChange={v => cambiar('estado', v)}
            options={[{ value: '', label: 'Todos' }, { value: 'vigente', label: 'Vigente' }, { value: 'anulado', label: 'Anulado' }]} />
        <Button variant="secondary" disabled={!hasFilters} onClick={limpiar} title="Limpiar filtros">
            <RotateCcw size={16} aria-hidden="true" /> Limpiar
        </Button>
    </div>
)

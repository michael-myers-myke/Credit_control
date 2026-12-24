import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'
import { useEffect, useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { Button, Modal, Pagination } from '../../../components/ui'
import { PageHeader } from '../../../components/common/PageHeader'
import { ErrorState } from '../../../components/common/ErrorState'
import { useAuth } from '../../../hooks/useAuth'
import { usePagination } from '../../../hooks/usePagination'
import { useGastos, useRutasGastos } from '../hooks/useGastos'
import { useGastosFilters } from '../hooks/useGastosFilters'
import { GastosStats } from '../components/GastosStats'
import { GastosFilters } from '../components/GastosFilters'
import { GastosTable, GastoDetalle } from '../components/GastosTable'
import { GastoFormModal } from '../components/GastoFormModal'
import { GastoAnulacionModal } from '../components/GastoAnulacionModal'
import { GastosOperacionesPanel } from '../components/GastosOperacionesPanel'
import { GASTOS_REGISTRO_QA_MODE, GASTO_STORAGE_EVENT, leerOperacion, esIdValido } from '../utils/gastoConfig'
import { gastoError } from '../utils/gastoErrors'

const EMPTY = []
const consultarLocal = id => {
    try { return { operacion: esIdValido(id) ? leerOperacion(id) : null, error: '' } }
    catch (error) { return { operacion: null, error: gastoError(error) } }
}
export const GastosPage = () => {
    const { usuario, sessionId } = useAuth()
    return <GastosContent key={`${usuario?.id}:${usuario?.rol}:${sessionId}`} usuario={usuario} sessionId={sessionId} />
}
const GastosContent = ({ usuario, sessionId }) => {
    const id = usuario?.id
    const admin = usuario?.rol === 'admin'
    const autorizado = esIdValido(id) && ['admin', 'cobrador'].includes(usuario?.rol)
    const opciones = { usuarioId: id, sessionId, enabled: autorizado }
    const historial = useGastos(opciones)
    const consultaRutas = useRutasGastos(opciones)
    const gastos = historial.isSuccess ? historial.data : EMPTY
    const rutas = consultaRutas.isSuccess ? consultaRutas.data : EMPTY
    const filtros = useGastosFilters(gastos)
    const pag = usePagination(filtros.filtrados, 10)
    const [local, setLocal] = useState(() => consultarLocal(id))
    const [modal, setModal] = useState(null)

    useEffect(() => {
        if (!RECUPERACION_DISPONIBLE || !esIdValido(id)) return
        const sincronizar = () => setLocal(consultarLocal(id))
        window.addEventListener('storage', sincronizar)
        window.addEventListener(GASTO_STORAGE_EVENT, sincronizar)
        window.addEventListener('focus', sincronizar)
        return () => {
            window.removeEventListener('storage', sincronizar)
            window.removeEventListener(GASTO_STORAGE_EVENT, sincronizar)
            window.removeEventListener('focus', sincronizar)
        }
    }, [id])

    const cerrar = () => {
        setModal(null)
        setLocal(consultarLocal(id))
    }
    const nuevo = () => {
        const actual = consultarLocal(id)
        setLocal(actual)
        if (!actual.error) setModal({ tipo: 'form', operacion: actual.operacion })
    }
    if (!autorizado) return <ErrorState title="Acceso no autorizado" description="No tienes permisos para consultar gastos." />

    // Incluir rutas históricas que pueden no aparecer en el selector de rutas activas.
    const rutasFiltro = [...new Map([
        ...gastos.map(g => [g.ruta_id, { id: g.ruta_id, nombre: g.ruta }]),
        ...rutas.map(r => [r.id, r])
    ]).values()]
    const gastoDetalle = modal?.tipo === 'detalle' && !historial.isFetching ? gastos.find(g => g.id === modal.gasto.id) : null
    const cargando = historial.isPending || historial.isFetching
    return <div className="space-y-5">
        <PageHeader title="Gestión de gastos" description="Consulta y administra los gastos operativos de tus rutas."
            actions={<div className="flex flex-wrap gap-2">
                <Button variant="secondary" disabled={historial.isFetching || consultaRutas.isFetching}
                    onClick={() => { void historial.refetch(); void consultaRutas.refetch() }}><RefreshCw size={17} /> Actualizar</Button>
                {GASTOS_REGISTRO_QA_MODE && <Button onClick={nuevo} disabled={Boolean(local.error || local.operacion) || !consultaRutas.isSuccess || !rutas.some(r => r.activa === true)}>
                    <Plus size={18} /> Nuevo gasto
                </Button>}
            </div>} />
        {!GASTOS_REGISTRO_QA_MODE && <p className="text-sm text-muted">Modo consulta. Las escrituras de Gastos únicamente están habilitadas en QA.</p>}
        {local.error && <p role="alert" className="rounded-control bg-red-50 p-3 text-sm text-danger">No se pudo recuperar el almacenamiento de operaciones: {local.error}. No se permiten nuevos registros hasta resolverlo.</p>}
        {local.operacion && <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p>Existe una operación sin resolver. Verifica su resultado antes de registrar otro gasto.</p>
            <Button variant="secondary" onClick={nuevo}>Recuperar operación</Button>
        </div>}
        {consultaRutas.isError && <div role="alert" className="text-sm text-danger">No se pudieron cargar las rutas: {gastoError(consultaRutas.error)}. Puedes consultar el historial.</div>}
        <GastosStats gastos={gastos} disponible={historial.isSuccess && !historial.isFetching} />
        {admin && <GastosOperacionesPanel administradorId={id} sessionId={sessionId} />}
        <GastosFilters {...filtros} rutas={rutasFiltro}
            cambiar={(campo, valor) => { filtros.cambiar(campo, valor); pag.resetPage() }}
            limpiar={() => { filtros.limpiar(); pag.resetPage() }} />
        {historial.isError ? <ErrorState description={gastoError(historial.error)} onRetry={() => void historial.refetch()} isRetrying={historial.isFetching} /> :
            <GastosTable gastos={pag.paginatedData} isLoading={cargando} hasFilters={filtros.hasFilters}
                puedeAnular={admin && GASTOS_REGISTRO_QA_MODE}
                onAnular={gasto => setModal({ tipo: 'anular', gasto })}
                onDetalle={gasto => setModal({ tipo: 'detalle', gasto })} />}
        {historial.isSuccess && !cargando && pag.totalItems > 0 && <Pagination currentPage={pag.currentPage}
            totalPages={pag.totalPages} totalItems={pag.totalItems} pageSize={pag.pageSize} onPageChange={pag.goToPage} />}
        {modal?.tipo === 'form' && <GastoFormModal usuarioId={id} rutas={rutas} recuperada={modal.operacion} onClose={cerrar} />}
        {modal?.tipo === 'anular' && admin && GASTOS_REGISTRO_QA_MODE && <GastoAnulacionModal administradorId={id} gasto={modal.gasto} onClose={cerrar} />}
        {modal?.tipo === 'detalle' && <Modal open title="Detalle de gasto" onClose={cerrar} size="lg">
            {historial.isFetching ? <p className="text-sm text-muted">Actualizando acceso al gasto...</p> : gastoDetalle ? <GastoDetalle gasto={gastoDetalle} /> : <p className="text-sm text-muted">El gasto ya no está disponible en el historial autorizado.</p>}
        </Modal>}
    </div>
}

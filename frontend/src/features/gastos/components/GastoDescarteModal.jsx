import { useState, useRef } from 'react'
import { toast } from 'sonner'
import { Button, Modal, Input, Select } from '../../../components/ui'
import { capturarSesionSolicitud, validarSesionSolicitud } from '../../../api/axiosClient'
import { GASTOS_REGISTRO_QA_MODE, CATEGORIAS_GASTOS, aCentavos, aTexto } from '../utils/gastoConfig'
import { descarteManualSchema } from '../schemas/gastosSchema'
import { gastoError } from '../utils/gastoErrors'
import { useDescartarGasto, useInvalidarGastos } from '../hooks/useGastoMutations'

export const GastoDescarteModal = ({ administradorId, seleccionada, onClose }) => {
    const manual = !seleccionada
    const [form, setForm] = useState(() => ({
        usuarioId: seleccionada?.usuario_id ?? '',
        idempotencyKey: seleccionada?.idempotency_key ?? '',
        ruta_id: seleccionada?.ruta_id ?? '',
        descripcion: seleccionada?.descripcion ?? '',
        monto: seleccionada?.monto ?? '',
        categoria: seleccionada?.categoria ?? '',
        fecha_operacion: seleccionada?.fecha_operacion ?? '',
        motivo: ''
    }))
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [confirmado, setConfirmado] = useState(false)
    const lock = useRef(false)
    const mutation = useDescartarGasto()
    const invalidar = useInvalidarGastos()
    const cambiar = (key, value) => {
        setConfirmado(false)
        setForm(prev => ({ ...prev, [key]: value }))
    }
    const submit = async e => {
        e.preventDefault()
        if (lock.current || !GASTOS_REGISTRO_QA_MODE || !confirmado) return
        const resultado = descarteManualSchema.safeParse(form)
        if (!resultado.success) { setError(resultado.error.issues[0].message); return }
        const { usuarioId, idempotencyKey, motivo, ...datos } = resultado.data
        datos.monto = aTexto(aCentavos(datos.monto))
        lock.current = true
        setOcupado(true)
        setError('')
        try {
            const sesion = capturarSesionSolicitud(administradorId)
            await mutation.mutateAsync({ administradorId, sesion, motivo, operacion: { usuarioId, idempotencyKey: idempotencyKey.toLowerCase(), datos } })
            validarSesionSolicitud(sesion)
            void invalidar()
            toast.success('Descarte confirmado. El UUID no podrá registrar un gasto.')
            onClose()
        } catch (err) {
            setError(gastoError(err) + ' Consulta de nuevo la revisión antes de repetir.')
            void invalidar()
        } finally {
            lock.current = false
            setOcupado(false)
        }
    }
    const campo = (key, label, props = {}) => <Input key={key} label={label} value={form[key]} readOnly={!manual}
        disabled={ocupado} onChange={e => cambiar(key, e.target.value)} {...props} />
    return <Modal open title="Descartar operación de gasto" description={manual ?
        'Usa únicamente los datos originales de una operación que requiere resolución.' :
        'Los datos de la operación no se pueden modificar.'} onClose={onClose} isSubmitting={ocupado} size="lg">
        <form onSubmit={submit} className="space-y-4">
            <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
                El descarte no anula gastos registrados ni cambia caja. Bloquea definitivamente el registro posterior con este UUID.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {campo('usuarioId', 'ID del usuario', { inputMode: 'numeric' })}
                {campo('ruta_id', 'ID de la ruta', { inputMode: 'numeric' })}
                <div className="sm:col-span-2">{campo('idempotencyKey', 'UUID original')}</div>
                {campo('monto', 'Monto original (COP)', { inputMode: 'decimal' })}
                {campo('fecha_operacion', 'Fecha original', { type: 'date' })}
                {manual ? <Select label="Categoría original" value={form.categoria} disabled={ocupado} onChange={v => cambiar('categoria', v)}
                    options={[{ value: '', label: 'Seleccionar categoría' }, ...CATEGORIAS_GASTOS.map(c => ({ value: c, label: c }))]} /> :
                    campo('categoria', 'Categoría original')}
                {campo('descripcion', 'Descripción original', { maxLength: 200 })}
            </div>
            <label className="block text-sm font-medium">Motivo del descarte
                <textarea value={form.motivo} maxLength={500} required rows={3} disabled={ocupado}
                    onChange={e => cambiar('motivo', e.target.value)} className="block mt-2 w-full rounded-control border border-border bg-surface p-3" />
            </label>
            <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={confirmado} disabled={ocupado} onChange={e => setConfirmado(e.target.checked)} />
                Confirmo que revisé los datos originales y que se debe descartar esta operación.
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={onClose} disabled={ocupado}>Cancelar</Button>
                <Button variant="danger" type="submit" loading={ocupado} disabled={!confirmado || !GASTOS_REGISTRO_QA_MODE}>Descartar operación</Button>
            </div>
        </form>
    </Modal>
}

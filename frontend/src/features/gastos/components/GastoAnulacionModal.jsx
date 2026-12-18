import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { capturarSesionSolicitud, validarSesionSolicitud } from '../../../api/axiosClient'
import { Button, Modal } from '../../../components/ui'
import { motivoSchema } from '../schemas/gastosSchema'
import { GASTOS_REGISTRO_QA_MODE } from '../utils/gastoConfig'
import { gastoError } from '../utils/gastoErrors'
import { formatMonto } from '../utils/gastoFormatters'
import { useAnularGasto, useInvalidarGastos } from '../hooks/useGastoMutations'

export const GastoAnulacionModal = ({ administradorId, gasto, onClose }) => {
    const [motivo, setMotivo] = useState('')
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const lock = useRef(false)
    const mutation = useAnularGasto()
    const invalidar = useInvalidarGastos()
    const submit = async e => {
        e.preventDefault()
        if (lock.current || !GASTOS_REGISTRO_QA_MODE) return
        const parsed = motivoSchema.safeParse(motivo)
        if (!parsed.success) { setError(parsed.error.issues[0].message); return }
        lock.current = true
        setOcupado(true)
        setError('')
        try {
            const sesion = capturarSesionSolicitud(administradorId)
            await mutation.mutateAsync({ administradorId, gasto, motivo: parsed.data, sesion })
            validarSesionSolicitud(sesion)
            void invalidar()
            toast.success('Gasto anulado correctamente.')
            onClose()
        } catch (err) {
            setError(gastoError(err) + ' Actualiza el historial y comprueba el estado antes de repetir.')
            void invalidar()
        } finally { lock.current = false; setOcupado(false) }
    }
    return <Modal open title="Anular gasto" description="La anulación conserva el registro original y su auditoría." onClose={onClose} isSubmitting={ocupado}>
        <form onSubmit={submit} className="space-y-4">
            <p className="text-sm">Gasto #{gasto.id} · {gasto.descripcion} · <strong>{formatMonto(gasto.monto)}</strong></p>
            <label className="block text-sm font-medium">Motivo de anulación
                <textarea required maxLength={500} value={motivo} disabled={ocupado}
                    onChange={e => setMotivo(e.target.value)} rows={4}
                    className="block mt-2 w-full rounded-control border border-border p-3 bg-surface" />
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={onClose} disabled={ocupado}>Cancelar</Button>
                <Button variant="danger" type="submit" loading={ocupado} disabled={!GASTOS_REGISTRO_QA_MODE}>Confirmar anulación</Button>
            </div>
        </form>
    </Modal>
}

import { axiosClient, capturarSesionSolicitud, validarSesionSolicitud } from '../../../api/axiosClient'
import {
    GASTOS_REGISTRO_QA_MODE, esIdValido, textoValido, coincidenDatos,
    validarOperacion, UUID_V4_REGEX, datosValidos
} from '../utils/gastoConfig'

const exigirQA = () => {
    if (!GASTOS_REGISTRO_QA_MODE) throw new Error('Escrituras de gastos QA deshabilitadas.')
}
const sesionPara = (id, sesion) => {
    const actual = sesion ?? capturarSesionSolicitud(id)
    if (actual.usuarioId !== id) throw new Error('La sesión no coincide con la operación.')
    validarSesionSolicitud(actual)
    return actual
}
const protegida = async (id, sesion, metodo, url, datos, opciones = {}) => {
    const original = sesionPara(id, sesion)
    const response = await axiosClient.request({
        method: metodo, url, data: datos, ...opciones,
        usuarioEsperadoId: id, tokenEsperado: original.token, sessionIdEsperado: original.sessionId
    })
    validarSesionSolicitud(original)
    if (response.config?.tokenSolicitud !== original.token ||
        response.config?.sessionIdSolicitud !== original.sessionId) {
        throw new Error('La respuesta pertenece a una sesión diferente.')
    }
    return response
}
const lista = async (id, signal, url) => {
    const r = await protegida(id, null, 'get', url, undefined, { signal })
    if (r.status !== 200 || !Array.isArray(r.data)) throw new Error('Respuesta de consulta inválida.')
    return r.data
}
export const obtenerGastos = ({ usuarioId, signal }) => lista(usuarioId, signal, '/gastos')
export const obtenerRutasGastos = ({ usuarioId, signal }) => lista(usuarioId, signal, '/rutas')
export const obtenerRevisionGastos = ({ usuarioId, signal }) => lista(usuarioId, signal, '/gastos/operaciones/revision')

const validarRemota = (original, remota, estado) => {
    if (remota?.usuario_id !== original.usuarioId ||
        remota.idempotency_key !== original.idempotencyKey.toLowerCase() ||
        remota.estado !== estado || !coincidenDatos(original.datos, remota)) {
        throw new Error('La operación remota no coincide con los datos originales.')
    }
    return remota
}


const validarGasto = (op, gasto) => {
    if (!esIdValido(gasto?.id) || gasto.usuario_id !== op.usuarioId ||
        gasto.idempotency_key !== op.idempotencyKey.toLowerCase() ||
        !['vigente', 'anulado'].includes(gasto.estado) ||
        !coincidenDatos(op.datos, gasto, gasto.fecha)) {
        throw new Error('El gasto confirmado no coincide con la operación original.')
    }
    return gasto
}


export const registrarGasto = async ({ operacion, sesion }) => {
    exigirQA()
    const op = validarOperacion(operacion)
    const r = await protegida(op.usuarioId, sesion, 'post', '/gastos', op.datos, {
        headers: { 'Idempotency-Key': op.idempotencyKey }
    })
    if (![200, 201].includes(r.status) || r.data?.reutilizado !== (r.status === 200)) {
        throw new Error('Respuesta de registro inesperada.')
    }
    return { gasto: validarGasto(op, r.data.gasto), reutilizado: r.status === 200 }
}


export const verificarOperacionGasto = async ({ operacion, sesion }) => {
    const op = validarOperacion(operacion)
    const r = await protegida(op.usuarioId, sesion, 'get', '/gastos/operaciones/' + op.idempotencyKey)
    const resultado = r.data
    const estado = resultado?.estado
    if (r.status !== 200) throw new Error('Respuesta de verificación inesperada.')
    if (estado === 'no_verificable') return { estado }
    if (estado === 'registrada' && resultado.acceso_gasto === false) {
        const remota = resultado.operacion
        if (remota?.usuario_id !== op.usuarioId || remota.idempotency_key !== op.idempotencyKey ||
            remota.estado !== 'registrada' || resultado.gasto !== undefined) {
            throw new Error('Confirmación mínima inválida.')
        }
        return { estado, acceso_gasto: false }
    }
    if (estado === 'registrada' && resultado.acceso_gasto === true) {
        const remota = validarRemota(op, resultado.operacion, estado)
        const gasto = validarGasto(op, resultado.gasto)
        if (remota.gasto_id !== gasto.id) throw new Error('El gasto asociado no coincide.')
        return { estado, acceso_gasto: true, gasto }
    }
    if (['pendiente', 'rechazada', 'descartada'].includes(estado)) {
        return { estado, operacion: validarRemota(op, resultado.operacion, estado) }
    }
    throw new Error('Estado de operación desconocido.')
}


export const anularGasto = async ({ administradorId, gasto, motivo, sesion }) => {
    exigirQA()
    if (!esIdValido(gasto?.id) || gasto.estado !== 'vigente' || !textoValido(motivo, 10, 500)) {
        throw new Error('Datos de anulación inválidos.')
    }
    const r = await protegida(administradorId, sesion, 'patch', '/gastos/' + gasto.id + '/anular', { motivo: motivo.trim() })
    const actual = r.data
    if (r.status !== 200 || actual?.id !== gasto.id || actual.estado !== 'anulado' ||
        actual.anulado_por !== administradorId || actual.motivo_anulacion !== motivo.trim() ||
        actual.ruta_id !== gasto.ruta_id || actual.usuario_id !== gasto.usuario_id ||
        actual.descripcion !== gasto.descripcion || actual.categoria !== gasto.categoria ||
        actual.monto !== gasto.monto || actual.fecha !== gasto.fecha) {
        throw new Error('No fue posible confirmar la anulación.')
    }
    return actual
}


export const descartarOperacionGasto = async ({ administradorId, operacion, motivo, sesion }) => {
    exigirQA()
    if (!esIdValido(operacion?.usuarioId) || !UUID_V4_REGEX.test(operacion?.idempotencyKey ?? '') ||
        !datosValidos(operacion.datos) || !textoValido(motivo, 10, 500)) {
        throw new Error('Datos de descarte inválidos.')
    }
    const r = await protegida(administradorId, sesion, 'patch',
        '/gastos/operaciones/' + operacion.usuarioId + '/' + operacion.idempotencyKey + '/descartar',
        { ...operacion.datos, motivo: motivo.trim() })
    if (r.status !== 200 || r.data?.estado !== 'descartada') throw new Error('Descarte no confirmado.')
    return validarRemota(operacion, r.data.operacion, 'descartada')
}

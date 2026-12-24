import { PRODUCCION_ACTIVA, RECUPERACION_DISPONIBLE } from '../../../config/operaciones'
import { capturarSesionSolicitud, validarSesionSolicitud } from '../../../api/axiosClient'

export const CATEGORIAS_GASTOS = Object.freeze([
    'Transporte', 'Combustible', 'Alimentación', 'Mantenimiento',
    'Papelería', 'Comunicaciones', 'Administrativos', 'Otros'
])
export const GASTOS_REGISTRO_QA_MODE =
    PRODUCCION_ACTIVA || (import.meta.env.DEV && import.meta.env.VITE_GASTOS_REGISTRO_QA === 'true')
export const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const esIdValido = id => Number.isInteger(id) && id > 0 && id <= 2147483647
export const GASTO_STORAGE_EVENT = 'gastos:operacion-pendiente'

export const hoyColombia = () => {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date())
    const parte = tipo => partes.find(p => p.type === tipo).value
    return [parte('year'), parte('month'), parte('day')].join('-')
}
export const fechaValida = fecha => {
    if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
    const d = new Date(fecha + 'T00:00:00Z')
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === fecha && Number(fecha.slice(0, 4)) >= 100
}
export const aCentavos = valor => {
    if (typeof valor !== 'string' || !/^\d{1,10}(\.\d{1,2})?$/.test(valor)) return null
    const [entero, decimal = ''] = valor.split('.')
    return BigInt(entero) * 100n + BigInt(decimal.padEnd(2, '0'))
}
export const aTexto = valor => `${valor / 100n}.${String(valor % 100n).padStart(2, '0')}`
export const textoValido = (texto, min, max) => typeof texto === 'string' &&
    [...texto.trim()].length >= min && [...texto.trim()].length <= max && !texto.includes('\u0000')
export const datosValidos = datos => {
    const monto = aCentavos(datos?.monto)
    return esIdValido(datos?.ruta_id) && textoValido(datos?.descripcion, 1, 200) &&
        datos.descripcion === datos.descripcion.trim() &&
        monto !== null && monto > 0n && CATEGORIAS_GASTOS.includes(datos.categoria) &&
        fechaValida(datos.fecha_operacion)
}
export const coincidenDatos = (original, remoto, fecha = remoto?.fecha_operacion) =>
    datosValidos(original) && original.ruta_id === remoto?.ruta_id &&
    original.descripcion === remoto?.descripcion && aCentavos(original.monto) === aCentavos(remoto?.monto) &&
    original.categoria === remoto?.categoria && original.fecha_operacion === fecha

export const validarOperacion = op => {
    if (!op || op.version !== 1 || !esIdValido(op.usuarioId) ||
        typeof op.idempotencyKey !== 'string' || !UUID_V4_REGEX.test(op.idempotencyKey) ||
        !Number.isFinite(Date.parse(op.creadaEn)) || !datosValidos(op.datos) ||
        Object.keys(op.datos).length !== 5) {
        throw new Error('La operación contiene datos inválidos.')
    }
    return op
}
export const obtenerStorageKey = usuarioId => {
    const entorno = import.meta.env.VITE_API_URL
    if (!esIdValido(usuarioId) || !entorno) throw new Error('No se pudo identificar al usuario o al entorno.')
    return ['credit-control:qa:gasto-pendiente:v1', encodeURIComponent(entorno), usuarioId].join(':')
}
export const leerOperacion = id => {
    if (!RECUPERACION_DISPONIBLE) return null
    const raw = localStorage.getItem(obtenerStorageKey(id))
    if (raw === null) return null
    const op = validarOperacion(JSON.parse(raw))
    if (op.usuarioId !== id) throw new Error('La operación pertenece a otro usuario.')
    return Object.freeze({ ...op, datos: Object.freeze({ ...op.datos }) })
}
const notificar = id => window.dispatchEvent(new CustomEvent(GASTO_STORAGE_EVENT, {
    detail: { storageKey: obtenerStorageKey(id) }
}))
export const guardarOperacion = (id, datos) => {
    if (!GASTOS_REGISTRO_QA_MODE) throw new Error('Registro QA deshabilitado.')
    if (leerOperacion(id)) throw new Error('Ya existe una operación pendiente.')
    const op = validarOperacion({
        version: 1, usuarioId: id, idempotencyKey: crypto.randomUUID(),
        creadaEn: new Date().toISOString(), datos
    })
    localStorage.setItem(obtenerStorageKey(id), JSON.stringify(op))
    notificar(id)
    return leerOperacion(id)
}
export const validarOperacionActual = op => {
    const actual = leerOperacion(op.usuarioId)
    if (!actual || actual.idempotencyKey !== op.idempotencyKey ||
        actual.creadaEn !== op.creadaEn || !coincidenDatos(actual.datos, op.datos)) {
        throw new Error('La operación pendiente cambió. Vuelve a consultarla.')
    }
    return actual
}
export const eliminarOperacion = op => {
    validarOperacionActual(op)
    localStorage.removeItem(obtenerStorageKey(op.usuarioId))
    notificar(op.usuarioId)
}
// La exclusión entre pestañas es obligatoria: sin Web Locks no se escribe.
export const conBloqueoOperacion = async (id, callback) => {
    if (!RECUPERACION_DISPONIBLE || typeof navigator.locks?.request !== 'function') {
        throw new Error('La coordinación de operaciones QA no está disponible.')
    }
    const sesion = capturarSesionSolicitud(id)
    return navigator.locks.request(obtenerStorageKey(id) + ':lock', {
        mode: 'exclusive', ifAvailable: true
    }, async lock => {
        if (!lock) throw new Error('Otra pestaña está procesando una operación.')
        validarSesionSolicitud(sesion)
        return callback(sesion)
    })
}

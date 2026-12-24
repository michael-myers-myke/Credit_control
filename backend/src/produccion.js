const enProduccion = (env = process.env) =>
    env.NODE_ENV === 'production' && env.OPERACIONES_PRODUCCION === 'true';

function opcionesServidor(env = process.env) {
    if (env.OPERACIONES_PRODUCCION === 'true' && env.NODE_ENV !== 'production') {
        throw new Error('Configura NODE_ENV=production para operaciones de producción');
    }
    if (env.NODE_ENV !== 'production') return {};
    if (!enProduccion(env)) throw new Error('Confirma OPERACIONES_PRODUCCION=true');
    for (const nombre of ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'FRONTEND_ORIGIN']) {
        if (!env[nombre]?.trim()) throw new Error('Falta ' + nombre);
    }
    if (!/^\d+$/.test(env.DB_PORT) || +env.DB_PORT < 1 || +env.DB_PORT > 65535) {
        throw new Error('DB_PORT inválido');
    }
    if (Buffer.byteLength(env.JWT_SECRET?.trim() || '') < 32) {
        throw new Error('JWT_SECRET requiere al menos 32 bytes aleatorios');
    }
    if (env.PAGOS_REGISTRO_QA === 'true' || env.GASTOS_REGISTRO_QA === 'true') {
        throw new Error('Desactiva las opciones QA en producción');
    }
    let url;
    try { url = new URL(env.FRONTEND_ORIGIN); } catch { throw new Error('FRONTEND_ORIGIN inválido'); }
    if (url.protocol !== 'https:' || url.origin !== env.FRONTEND_ORIGIN) {
        throw new Error('FRONTEND_ORIGIN debe ser un origen HTTPS sin ruta ni barra final');
    }
    return { origin: url.origin };
}

module.exports = { enProduccion, opcionesServidor };

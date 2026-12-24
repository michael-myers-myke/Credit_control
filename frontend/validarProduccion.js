export function validarProduccion(env) {
    if (env.VITE_OPERACIONES_PRODUCCION !== 'true') return
    if (Object.keys(env).some(k => /(_QA|_DEMO)$/.test(k) && env[k] === 'true')) {
        throw new Error('Desactiva QA y demo antes de publicar')
    }
    const api = env.VITE_API_URL
    if (api === '/api') return
    let url
    try { url = new URL(api) } catch { throw new Error('Configura VITE_API_URL') }
    if (url.protocol !== 'https:' || api !== url.origin + '/api') {
        throw new Error('VITE_API_URL debe ser /api o un origen HTTPS seguido de /api')
    }
}

import { test, expect } from 'vitest'
import { validarProduccion } from '../../../validarProduccion'

test('la compilación operativa admite una API segura y excluye demo y QA', () => {
    const env = { VITE_OPERACIONES_PRODUCCION: 'true', VITE_API_URL: '/api' }
    expect(() => validarProduccion(env)).not.toThrow()
    expect(() => validarProduccion({ ...env, VITE_API_URL: 'https://api.example.org/api' })).not.toThrow()
    for (const cambio of [
        { VITE_API_URL: '' }, { VITE_API_URL: 'http://example.org/api' },
        { VITE_PAGOS_REGISTRO_QA: 'true' }, { VITE_CREDITOS_DEMO: 'true' }
    ]) expect(() => validarProduccion({ ...env, ...cambio })).toThrow()
})

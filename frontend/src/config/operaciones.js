// La activación local de QA nunca habilita operaciones en el sitio publicado.
export const PRODUCCION_ACTIVA =
    import.meta.env.PROD && import.meta.env.VITE_OPERACIONES_PRODUCCION === 'true'

export const RECUPERACION_DISPONIBLE = import.meta.env.DEV || PRODUCCION_ACTIVA

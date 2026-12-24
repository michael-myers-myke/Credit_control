import { PRODUCCION_ACTIVA } from '../../../config/operaciones'

// Configuración centralizada del módulo Créditos

export const CREDITOS_DEMO_MODE =
    import.meta.env.DEV &&
    import.meta.env.VITE_CREDITOS_DEMO === 'true'


// Vista previa HTTP en desarrollo

export const CREDITOS_PREVIEW_QA_MODE =
    PRODUCCION_ACTIVA || (import.meta.env.DEV && import.meta.env.VITE_CREDITOS_PREVIEW_QA === 'true')


// Pruebas de registro persistente

export const CREDITOS_REGISTRO_QA_MODE =
    PRODUCCION_ACTIVA || (import.meta.env.DEV && import.meta.env.VITE_CREDITOS_REGISTRO_QA === 'true')


// Escenarios exclusivos de demostración

export const CREDITOS_QA_CONFIG = Object.freeze({

    escenarioRegistro: 'success',

    escenarioPreview: 'corto'

})

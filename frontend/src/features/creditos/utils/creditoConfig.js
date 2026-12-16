
// Configuración centralizada del módulo Créditos

export const CREDITOS_DEMO_MODE =

    import.meta.env.DEV &&

    import.meta.env.VITE_CREDITOS_DEMO === 'true'


// Escenarios exclusivos de demostración

export const CREDITOS_QA_CONFIG = Object.freeze({

    escenarioRegistro: 'success',

    escenarioPreview: 'corto'

})

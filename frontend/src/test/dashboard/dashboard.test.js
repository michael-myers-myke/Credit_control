import {

    test,

    expect,

    vi,

    beforeEach,

    afterEach

} from 'vitest'


import {

    createElement,

    act

} from 'react'


import {

    createRoot

} from 'react-dom/client'


import {

    QueryClient,

    QueryClientProvider

} from '@tanstack/react-query'


import {

    parametrosDashboard

} from '../../features/dashboard/utils/dashboardFiltros'


import {

    consultarDashboard

} from '../../features/dashboard/api/dashboardApi'


import {

    useDashboard

} from '../../features/dashboard/hooks/useDashboard'


// ==========================================
// SIMULACIÓN DE DEPENDENCIAS
// ==========================================

const mock = vi.hoisted(() => ({

    request: vi.fn(),

    auth: {}
}))


vi.mock('../../hooks/useAuth', () => ({

    useAuth: () => mock.auth
}))


vi.mock('../../utils/authStorage', () => ({

    getSession: () => mock.auth
}))


vi.mock('../../api/axiosClient', () => ({

    axiosClient: {
        request: mock.request
    },

    capturarSesionSolicitud: () => ({

        token: 'prueba',

        sessionId: mock.auth.sessionId
    }),

    validarSesionSolicitud: vi.fn()
}))


let root

let client

let resultado


// ==========================================
// CONFIGURACIÓN DE CADA PRUEBA
// ==========================================

beforeEach(() => {

    vi.stubGlobal(
        'IS_REACT_ACT_ENVIRONMENT',
        true
    )


    root = createRoot(
        document.createElement('div')
    )


    client = new QueryClient()


    mock.auth = {

        usuario: {
            id: 1,
            rol: 'admin'
        },

        sessionId: 'a'
    }


    mock.request.mockImplementation(

        async ({ url }) => ({

            data: {

                periodos: {

                    actual: {
                        hasta: '2025-01-31'
                    }
                },

                actual: url.endsWith('evolucion')

                    ? []

                    : {
                        rutas: []
                    },

                rutas: [],

                distribucion: {},

                destacados: {}
            }
        })
    )
})


afterEach(() => {

    act(() => root.unmount())

    client.clear()
})


// ==========================================
// MONTAJE DEL HOOK
// ==========================================

async function montar(filtros) {

    function Vista() {

        resultado = useDashboard(filtros)

        return null
    }


    await act(async () =>

        root.render(

            createElement(

                QueryClientProvider,

                {
                    client
                },

                createElement(Vista)
            )
        )
    )


    for (
        let i = 0;
        resultado.cargando && i < 100;
        i++
    ) {

        await act(async () => {

            await new Promise(
                resolve => setTimeout(resolve, 10)
            )
        })
    }


    expect(
        resultado.cargando
    ).toBe(false)
}


// ==========================================
// PRUEBA 1
// FILTROS PREDETERMINADOS
// ==========================================

test(
    'mes por defecto y ruta numérica sin fechas residuales',

    () => {

        expect(

            parametrosDashboard({

                rutaId: '2',

                desde: '2025-01-01'
            })

        ).toEqual({

            periodo: 'mes',

            comparar: 'anterior',

            ruta_id: 2
        })
    }
)


// ==========================================
// PRUEBA 2
// VALIDACIÓN DE FILTROS
// ==========================================

test(
    'acepta 366 días y rechaza 367, fechas imposibles y rutas inválidas',

    () => {

        const p = {

            periodo: 'personalizado',

            desde: '2024-01-01',

            hasta: '2024-12-31'
        }


        expect(

            parametrosDashboard(p).hasta

        ).toBe(p.hasta)


        for (const hasta of [

            '2025-01-01',

            '2024-02-30',

            '2023-12-31'

        ]) {

            expect(

                () => parametrosDashboard({
                    ...p,
                    hasta
                })

            ).toThrow()
        }


        expect(

            () => parametrosDashboard({
                rutaId: 0
            })

        ).toThrow()
    }
)


// ==========================================
// PRUEBA 3
// CONSULTAS DEL ADMINISTRADOR
// ==========================================

test(
    'admin consulta cuatro secciones con señal y sesión',

    async () => {

        await montar({
            rutaId: '2'
        })


        expect(
            mock.request
        ).toHaveBeenCalledTimes(4)


        expect(
            resultado.datos.rendimiento
        ).toBeDefined()


        for (const [config] of mock.request.mock.calls) {

            expect(
                config.params.ruta_id
            ).toBe(2)

            expect(
                config.sessionIdEsperado
            ).toBe('a')

            expect(
                config.signal
            ).toBeDefined()
        }
    }
)


// ==========================================
// PRUEBA 4
// CAMBIO DE ADMINISTRADOR A COBRADOR
// ==========================================

test(
    'al pasar a cobrador elimina rendimiento y actualiza solo tres secciones',

    async () => {

        await montar()


        mock.request.mockClear()


        mock.auth = {

            usuario: {
                id: 8,
                rol: 'cobrador'
            },

            sessionId: 'b'
        }


        await montar()


        expect(
            resultado.datos.rendimiento
        ).toBeUndefined()


        await act(async () => {

            await resultado.actualizar()
        })


        expect(
            mock.request
        ).toHaveBeenCalledTimes(6)


        expect(

            mock.request.mock.calls.some(

                ([c]) =>
                    c.url.endsWith('rendimiento')
            )

        ).toBe(false)
    }
)


// ==========================================
// PRUEBA 5
// SESIÓN Y FILTROS INVÁLIDOS
// ==========================================

test(
    'sin sesión o con filtros incompletos no envía solicitudes',

    async () => {

        await montar({

            periodo: 'personalizado'
        })


        expect(
            resultado.errorFiltros
        ).toBeTruthy()


        mock.auth = {}


        await montar()


        expect(
            resultado.autorizado
        ).toBe(false)


        expect(
            mock.request
        ).not.toHaveBeenCalled()
    }
)


// ==========================================
// PRUEBA 6
// CAMBIO DE ROL DURANTE LA SOLICITUD
// ==========================================

test(
    'descarta respuestas si cambia el rol durante la solicitud',

    async () => {

        const p = consultarDashboard(

            'resumen',

            {
                usuarioId: 1,
                rol: 'admin',
                sessionId: 'a'
            },

            {}
        )


        mock.auth.usuario.rol = 'cobrador'


        await expect(
            p
        ).rejects.toThrow(/rol/)
    }
)


// ==========================================
// PRUEBA 7
// ERRORES PARCIALES
// ==========================================

test(
    'un error parcial conserva las demás secciones',

    async () => {

        mock.request.mockResolvedValueOnce({
            data: {}
        })


        await montar()


        expect(
            resultado.errores.resumen
        ).toBeDefined()


        expect(
            resultado.datos.cartera
        ).toBeDefined()
    }
)
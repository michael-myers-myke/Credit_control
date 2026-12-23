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

    DashboardPage

} from '../../features/dashboard/pages/DashboardPage'


// ==========================================
// CONFIGURACIÓN DE MOCKS
// ==========================================

const mock = vi.hoisted(() => ({

    consulta: vi.fn(),

    actualizar: vi.fn(),

    rutas: vi.fn(),

    auth: {}
}))


vi.mock('../../hooks/useAuth', () => ({

    useAuth: () => mock.auth
}))


vi.mock(
    '../../features/caja/hooks/useCaja',

    () => ({

        useRutasCaja: () => ({

            data: [

                {
                    id: 1,
                    nombre: 'Cobro Sociedad'
                },

                {
                    id: 2,
                    nombre: 'Ruta Sur'
                }
            ],

            isPending: false,

            isError: false,

            isSuccess: true,

            refetch: mock.rutas
        })
    })
)


vi.mock(
    '../../features/dashboard/hooks/useDashboard',

    () => ({

        useDashboard: mock.consulta
    })
)


// ==========================================
// VARIABLES GENERALES
// ==========================================

let root

let vista


// ==========================================
// DATOS FINANCIEROS DE PRUEBA
// ==========================================

function crearRespuesta() {

    return {

        autorizado: true,

        cargando: false,

        actualizando: false,

        actualizar: mock.actualizar,

        errores: {},

        errorFiltros: null,


        datos: {

            resumen: {

                periodos: {

                    actual: {

                        desde: '2026-01-01',

                        hasta: '2026-01-31',

                        dias: 31
                    },

                    comparacion: {

                        desde: '2025-12-01',

                        hasta: '2025-12-31',

                        dias: 31
                    }
                },


                actual: {

                    general: {

                        recaudado: '9500000.00',

                        capitalRecuperado: '7500000.00',

                        interesesRecaudados: '2000000.00',

                        gastos: '350000.00',

                        resultadoOperativo: '1650000.00',

                        capitalPendienteAlCorte:
                            '10500000.00'
                    },

                    rutas: [

                        {
                            rutaId: 1,
                            nombre: 'Cobro Sociedad'
                        },

                        {
                            rutaId: 2,
                            nombre: 'Ruta Sur'
                        }
                    ]
                },


                anterior: {

                    general: {

                        recaudado: '8000000.00',

                        capitalRecuperado: '6500000.00',

                        interesesRecaudados: '1500000.00',

                        gastos: '400000.00',

                        resultadoOperativo: '1100000.00',

                        capitalPendienteAlCorte:
                            '9000000.00'
                    }
                },


                variacion: {

                    distintaDuracion: false,

                    indicadores: {

                        recaudado: {

                            diferencia: '1500000.00',

                            porcentaje: '18.75',

                            impacto: 'favorable',

                            estado: 'comparable'
                        },


                        interesesRecaudados: {

                            diferencia: '500000.00',

                            porcentaje: '33.33',

                            impacto: 'favorable',

                            estado: 'comparable'
                        },


                        gastos: {

                            diferencia: '-50000.00',

                            porcentaje: '-12.50',

                            impacto: 'favorable',

                            estado: 'comparable'
                        },


                        resultadoOperativo: {

                            diferencia: '550000.00',

                            porcentaje: '50.00',

                            impacto: 'favorable',

                            estado: 'comparable'
                        }
                    }
                }
            }
        }
    }
}


// ==========================================
// CONFIGURACIÓN INICIAL
// ==========================================

beforeEach(() => {

    vi.clearAllMocks()


    vi.stubGlobal(
        'IS_REACT_ACT_ENVIRONMENT',
        true
    )


    // Desactivar animaciones durante las pruebas.

    vi.stubGlobal(

        'matchMedia',

        vi.fn().mockImplementation(query => ({

            matches: true,

            media: query,

            onchange: null,

            addListener: vi.fn(),

            removeListener: vi.fn(),

            addEventListener: vi.fn(),

            removeEventListener: vi.fn(),

            dispatchEvent: vi.fn()

        }))
    )


    // Crear contenedor temporal.

    vista = document.createElement('div')

    document.body.appendChild(vista)


    root = createRoot(vista)


    // Simular sesión del administrador.

    mock.auth = {

        usuario: {

            id: 1,

            nombre: 'Luis',

            rol: 'admin'
        },

        sessionId: 'sesion-admin'
    }


    mock.consulta.mockReturnValue(
        crearRespuesta()
    )
})


// ==========================================
// LIMPIEZA DESPUÉS DE CADA PRUEBA
// ==========================================

afterEach(() => {

    act(() => {

        root.unmount()
    })


    vista.remove()


    vi.unstubAllGlobals()
})


// ==========================================
// RENDERIZAR DASHBOARD
// ==========================================

function renderDashboard() {

    act(() => {

        root.render(
            createElement(DashboardPage)
        )
    })
}


// ==========================================
// CAMBIAR VALOR DE UN SELECTOR
// ==========================================

function cambiarSelector(selector, valor) {

    act(() => {

        selector.value = valor

        selector.dispatchEvent(

            new Event(
                'change',
                {
                    bubbles: true
                }
            )
        )
    })
}


// ==========================================
// PRUEBA 1
// INDICADORES DEL ADMINISTRADOR
// ==========================================

test(

    'el administrador visualiza los cinco indicadores financieros',

    () => {

        renderDashboard()


        expect(

            vista.querySelectorAll('article')

        ).toHaveLength(5)


        expect(
            vista.textContent
        ).toContain('Resultado operativo')


        expect(
            vista.textContent
        ).toContain('Recaudado')


        expect(
            vista.textContent
        ).toContain('Intereses recaudados')


        expect(
            vista.textContent
        ).toContain('Gastos')


        expect(
            vista.textContent
        ).toContain('Cartera pendiente')

    }
)


// ==========================================
// PRUEBA 2
// SALUDO PERSONALIZADO
// ==========================================

test(

    'muestra el nombre del usuario autenticado',

    () => {

        renderDashboard()


        expect(

            vista.querySelector('h1').textContent

        ).toContain('Luis')


        expect(

            vista.textContent

        ).toContain(
            'Así está evolucionando tu negocio.'
        )
    }
)


// ==========================================
// PRUEBA 3
// RESTRICCIONES DEL COBRADOR
// ==========================================

test(

    'el cobrador únicamente visualiza recaudo y gastos',

    () => {

        mock.auth = {

            usuario: {

                id: 8,

                nombre: 'Carlos',

                rol: 'cobrador'
            },

            sessionId: 'sesion-cobrador'
        }


        renderDashboard()


        expect(

            vista.querySelectorAll('article')

        ).toHaveLength(2)


        expect(
            vista.textContent
        ).toContain('Recaudado')


        expect(
            vista.textContent
        ).toContain('Gastos')


        expect(
            vista.textContent
        ).not.toContain('Resultado operativo')


        expect(
            vista.textContent
        ).not.toContain('Cartera pendiente')


        expect(
            vista.textContent
        ).not.toContain('Intereses recaudados')


        expect(

            vista.querySelector('[role="meter"]')

        ).toBeNull()

    }
)


// ==========================================
// PRUEBA 4
// ACTUALIZACIÓN MANUAL
// ==========================================

test(

    'el botón actualizar recarga indicadores y rutas',

    () => {

        renderDashboard()


        const boton = Array.from(

            vista.querySelectorAll('button')

        ).find(

            elemento =>
                elemento.textContent.includes(
                    'Actualizar'
                )
        )


        expect(boton).toBeDefined()


        act(() => {

            boton.click()
        })


        expect(

            mock.actualizar

        ).toHaveBeenCalledTimes(1)


        expect(

            mock.rutas

        ).toHaveBeenCalledTimes(1)

    }
)


// ==========================================
// PRUEBA 5
// APLICACIÓN MANUAL DE FILTROS
// ==========================================

// ==========================================
// Confirmación de filtros del dashboard
// ==========================================

// ==========================================
// Confirmación de filtros del dashboard
// ==========================================

test(
    'el cambio de ruta espera la confirmación de filtros',
    async () => {

        const {
            useDashboard,
        } = await import(
            '../../features/dashboard/hooks/useDashboard'
        )

        const {
            createElement,
            act,
        } = await import('react')

        const {
            createRoot,
        } = await import('react-dom/client')

        const pagina = await import(
            '../../features/dashboard/pages/DashboardPage'
        )

        const Componente =
            pagina.DashboardPage ?? pagina.default

        const contenedor = document.createElement('div')

        document.body.appendChild(contenedor)

        const raiz = createRoot(contenedor)

        try {

            // Renderizar Dashboard

            await act(async () => {
                raiz.render(
                    createElement(Componente),
                )
            })


            // Localizar botón de filtros

            const toggle = contenedor.querySelector(
                'button[aria-expanded][aria-controls]',
            )

            expect(toggle).toBeTruthy()


            // Abrir panel de filtros

            await act(async () => {
                toggle.click()
            })

            expect(
                toggle.getAttribute('aria-expanded'),
            ).toBe('true')


            // Obtener panel

            const panel = document.getElementById(
                toggle.getAttribute('aria-controls'),
            )

            expect(panel).toBeTruthy()


            // Obtener selector de rutas

            const ruta = panel.querySelector('select')

            expect(ruta).toBeTruthy()


            // Seleccionar ruta

            await act(async () => {
                ruta.value = '2'

                ruta.dispatchEvent(
                    new Event('change', {
                        bubbles: true,
                    }),
                )
            })


            // Verificar selección temporal

            expect(ruta.value).toBe('2')


            // Verificar que todavía no se aplican
            // los filtros al Dashboard

            expect(
                useDashboard.mock.lastCall[0].rutaId,
            ).toBe('')


            // Localizar botón Aplicar filtros

            const aplicar = Array.from(
                panel.querySelectorAll('button'),
            ).find(
                boton =>
                    boton.textContent.trim() === 'Aplicar filtros',
            )

            expect(aplicar).toBeTruthy()


            // Aplicar filtros

            await act(async () => {
                aplicar.click()
            })


            // Verificar actualización de ruta

            expect(
                useDashboard.mock.lastCall[0].rutaId,
            ).toBe('2')


            // Verificar cierre automático del panel

            expect(
                toggle.getAttribute('aria-expanded'),
            ).toBe('false')

        } finally {

            // Liberar recursos de la prueba

            await act(async () => {
                raiz.unmount()
            })

            contenedor.remove()
        }
    },
)


// ==========================================
// PRUEBA 6
// PERÍODO PERSONALIZADO
// ==========================================

test(

    'el período personalizado muestra ambos campos de fecha',

    () => {

        renderDashboard()


        expect(

            vista.querySelectorAll(
                'input[type="date"]'
            )

        ).toHaveLength(0)


        const selectores =
            vista.querySelectorAll('select')


        cambiarSelector(

            selectores[1],

            'personalizado'
        )


        expect(

            vista.querySelectorAll(
                'input[type="date"]'
            )

        ).toHaveLength(2)


        expect(
            vista.textContent
        ).toContain('Desde')


        expect(
            vista.textContent
        ).toContain('Hasta')

    }
)


// ==========================================
// PRUEBA 7
// MENSAJE DE CRECIMIENTO
// ==========================================

test(

    'muestra el mensaje cuando mejora el resultado operativo',

    () => {

        renderDashboard()


        expect(

            vista.textContent

        ).toContain(
            'Tu resultado mejoró'
        )


        expect(

            vista.textContent

        ).toContain(
            '50,00 %'
        )
    }
)


// ==========================================
// PRUEBA 8
// RESULTADO OPERATIVO NEGATIVO
// ==========================================

test(

    'advierte cuando los gastos superan los intereses',

    () => {

        const respuesta = crearRespuesta()


        respuesta.datos.resumen.actual.general = {

            ...respuesta.datos.resumen.actual.general,

            interesesRecaudados: '200000.00',

            gastos: '350000.00',

            resultadoOperativo: '-150000.00'
        }


        mock.consulta.mockReturnValue(
            respuesta
        )


        renderDashboard()


        expect(vista.textContent).toContain(
            'Te faltaron',
        )

        expect(vista.textContent).toContain(
            '150.000',
        )

        expect(vista.textContent).toContain(
            'para alcanzar el punto de equilibrio.',
        )

        expect(vista.textContent).toContain(
            'Cobertura de gastos',
        )

        expect(vista.textContent).toContain(
            '57,14 %',
        )
    }
)


// ==========================================
// PRUEBA 9
// BARRA DE INTERESES CONSERVADOS
// ==========================================

test(

    'calcula correctamente el porcentaje de intereses después de gastos',

    () => {

        renderDashboard()


        const barra = vista.querySelector(
            '[role="meter"]'
        )


        expect(barra).not.toBeNull()


        expect(

            Number(
                barra.getAttribute(
                    'aria-valuenow'
                )
            )

        ).toBeCloseTo(82.5)


        expect(

            vista.textContent

        ).toContain('82,50 %')
    }
)


// ==========================================
// PRUEBA 10
// ESTADO DE CARGA
// ==========================================

test(

    'muestra skeletons durante la carga inicial',

    () => {

        mock.consulta.mockReturnValue({

            autorizado: true,

            cargando: true,

            actualizando: true,

            actualizar: mock.actualizar,

            errores: {},

            errorFiltros: null,

            datos: {}
        })


        renderDashboard()


        expect(

            vista.querySelector('[role="status"]')

        ).not.toBeNull()


        expect(

            vista.textContent

        ).toContain(
            'Cargando indicadores financieros'
        )


        expect(

            vista.querySelectorAll('article')

        ).toHaveLength(0)
    }
)


// ==========================================
// PRUEBA 11
// ERROR DE CONSULTA
// ==========================================

test(

    'un fallo del resumen muestra un mensaje de error',

    () => {

        mock.consulta.mockReturnValue({

            autorizado: true,

            cargando: false,

            actualizando: false,

            actualizar: mock.actualizar,

            errores: {

                resumen: new Error(
                    'Error de prueba'
                )
            },

            errorFiltros: null,

            datos: {}
        })


        renderDashboard()


        expect(

            vista.querySelector('[role="alert"]')

        ).not.toBeNull()


        expect(

            vista.textContent

        ).toContain(
            'Error al consultar'
        )


        expect(

            vista.querySelectorAll('article')

        ).toHaveLength(0)
    }
)


// ==========================================
// PRUEBA 12
// USUARIO SIN SESIÓN
// ==========================================

test(

    'impide mostrar el dashboard sin una sesión autorizada',

    () => {

        mock.auth = {

            usuario: null,

            sessionId: null
        }


        renderDashboard()


        expect(

            vista.textContent

        ).toContain(
            'No hay una sesión autorizada.'
        )


        expect(

            mock.consulta

        ).not.toHaveBeenCalled()


        expect(

            vista.querySelectorAll('article')

        ).toHaveLength(0)
    }
)
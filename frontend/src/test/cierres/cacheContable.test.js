import {
    expect,
    it,
    vi
} from 'vitest'

import {
    QueryClient,
    QueryObserver,
    QueryClientProvider
} from '@tanstack/react-query'

import {
    renderToString
} from 'react-dom/server'

import {
    createElement
} from 'react'

import {
    useInvalidarCaja
} from '../../features/caja/hooks/useCajaMutations'


// ==========================================
// CLAVES DE CONSULTA
// ==========================================

const caja = [

    'caja',

    'resumen',

    1,

    'sesion',

    2

]


const cierres = [

    'cierres',

    'historial',

    1,

    'sesion',

    2

]


const usuarios = ['usuarios']


// ==========================================
// INTEGRACIÓN DE CACHÉ CONTABLE
// ==========================================

it(
    'actualiza cierres activos e invalida caja sin afectar usuarios',

    async () => {

        const cliente = new QueryClient()

        let invalidar


        // Ejecutar el hook dentro de React.

        function Prueba() {

            invalidar = useInvalidarCaja()

            return null

        }


        renderToString(

            createElement(

                QueryClientProvider,

                { client: cliente },

                createElement(Prueba)

            )

        )


        // Preparar la información almacenada.

        cliente.setQueryData(caja, 100)

        cliente.setQueryData(cierres, [])

        cliente.setQueryData(usuarios, [])


        // Simular la respuesta actualizada del servidor.

        const consultar = vi.fn().mockResolvedValue([

            { id: 7 }

        ])


        // Mantener activa la consulta de cierres.

        const observador = new QueryObserver(

            cliente,

            {

                queryKey: cierres,

                queryFn: consultar,

                staleTime: Infinity

            }

        )


        const salir = observador.subscribe(() => {})


        try {

            // La consulta comienza con datos vigentes.

            expect(

                consultar

            ).not.toHaveBeenCalled()


            // Ejecutar el hook real de invalidación.

            await invalidar()


            // Comprobar actualización de cierres.

            expect(

                consultar

            ).toHaveBeenCalledTimes(1)


            expect(

                cliente.getQueryData(cierres)

            ).toEqual([

                { id: 7 }

            ])


            // Comprobar invalidación de Caja.

            expect(

                cliente.getQueryState(caja).isInvalidated

            ).toBe(true)


            // Comprobar independencia de Usuarios.

            expect(

                cliente.getQueryState(usuarios).isInvalidated

            ).toBe(false)


        } finally {

            salir()

            cliente.clear()

        }

    }

)
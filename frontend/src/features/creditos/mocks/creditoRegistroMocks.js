
// Servicio simulado exclusivamente para desarrollo

const esperar = ms => {

    return new Promise(resolve => {

        setTimeout(resolve, ms)

    })

}


// Escenarios ficticios de prueba

const ESCENARIOS_ERROR = {

    400: 'Los datos de prueba no son válidos.',

    401: 'Sesión de prueba expirada.',

    403: 'Acceso denegado en la simulación.',

    404: 'El recurso de prueba no existe.',

    409: 'Existe un conflicto en los datos de prueba.',

    500: 'Detalle técnico interno de prueba.'

}


// Construir un error similar a Axios

const crearErrorSimulado = (status, message) => {

    const error = new Error(message)

    error.response = {

        status,

        data: {

            message

        }

    }

    return error

}


export const simularRegistroCredito = async ({

    escenario = 'success'

} = {}) => {

    // Impedir ejecución en producción

    if (!import.meta.env.DEV) {

        throw new Error(
            'La simulación solo está disponible en desarrollo.'
        )

    }


    // Simular latencia

    await esperar(1500)


    // Simular respuesta exitosa

    if (escenario === 'success') {

        return {

            id: 'QA-001',

            status: 201,

            simulado: true,

            message: 'Simulación completada correctamente.'

        }

    }


    // Simular error de conexión

    if (escenario === 'network') {

        const error = new Error('Network Error')

        error.request = {}

        throw error

    }


    // Compatibilidad con el escenario anterior

    const status = escenario === 'error'

        ? 500

        : Number(escenario)


    // Simular error HTTP

    if (Object.hasOwn(ESCENARIOS_ERROR, status)) {

        throw crearErrorSimulado(

            status,

            ESCENARIOS_ERROR[status]

        )

    }


    // Escenario desconocido

    throw new Error(
        'Escenario de prueba no reconocido.'
    )

}


import axios from 'axios'


// Campos permitidos en el contrato

const CAMPOS_PERMITIDOS = [

    'cliente_id',
    'monto',
    'tasa_interes',
    'num_cuotas',
    'periodicidad',
    'fecha_desembolso'

]


// Validar la estructura de una solicitud ficticia

const validarContrato = datos => {

    const campos = Object.keys(datos)

    const estructuraValida =

        campos.length === CAMPOS_PERMITIDOS.length &&

        CAMPOS_PERMITIDOS.every(
            campo => Object.hasOwn(datos, campo)
        )

    if (!estructuraValida) {

        throw new Error(
            'La estructura del contrato no es válida.'
        )

    }

    const tiposValidos =

        Number.isInteger(datos.cliente_id) &&

        typeof datos.monto === 'string' &&

        typeof datos.tasa_interes === 'string' &&

        Number.isInteger(datos.num_cuotas) &&

        typeof datos.periodicidad === 'string' &&

        typeof datos.fecha_desembolso === 'string'

    if (!tiposValidos) {

        throw new Error(
            'Los tipos del contrato no son válidos.'
        )

    }

}


// Adaptador Axios sin conexión al servidor

const adaptadorQA = async config => {

    if (!import.meta.env.DEV) {

        throw new Error(
            'El adaptador QA solo funciona en desarrollo.'
        )

    }

    if (

        config.method !== 'post' ||

        config.url !== '/creditos'

    ) {

        throw new Error(
            'Método o ruta incorrectos.'
        )

    }

    const datos = JSON.parse(config.data)

    validarContrato(datos)

    return {

        status: 201,

        statusText: 'Created',

        headers: {},

        config,

        data: {

            id: 'QA-HTTP-001',

            simulado: true,

            contratoValido: true,

            message: 'Contrato HTTP validado.'

        }

    }

}


// Instancia independiente de Axios

const axiosCreditoQA = axios.create({

    adapter: adaptadorQA

})


// Ejecutar exclusivamente una prueba HTTP

export const probarContratoCredito = async datos => {

    if (!import.meta.env.DEV) {

        throw new Error(
            'Prueba no disponible en producción.'
        )

    }

    const response = await axiosCreditoQA.post(

        '/creditos',

        datos

    )

    return {

        status: response.status,

        data: response.data

    }

}

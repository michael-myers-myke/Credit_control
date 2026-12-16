
import {
    probarContratoCredito
} from './creditoHttpMock'


const datosQA = {

    cliente_id: 1,

    monto: '100000.00',

    tasa_interes: '10.00',

    num_cuotas: 2,

    periodicidad: 'semanal',

    fecha_desembolso: '2026-12-01'

}


export const ejecutarPruebasContrato = async () => {

    const escenarios = [

        {

            nombre: 'Contrato válido',

            datos: datosQA,

            debeFallar: false

        },

        {

            nombre: 'Campo adicional no permitido',

            datos: {

                ...datosQA,

                ruta_id: 1

            },

            debeFallar: true

        },

        {

            nombre: 'Tipo incorrecto de cliente_id',

            datos: {

                ...datosQA,

                cliente_id: '1'

            },

            debeFallar: true

        },

        {

            nombre: 'Tipo incorrecto de monto',

            datos: {

                ...datosQA,

                monto: 100000

            },

            debeFallar: true

        },

        {

            nombre: 'Campo obligatorio ausente',

            datos: {

                cliente_id: 1

            },

            debeFallar: true

        }

    ]


    const resultados = []


    for (const escenario of escenarios) {

        let fallo = false

        let detalle


        try {

            const response = await probarContratoCredito(
                escenario.datos
            )

            if (

                response.status !== 201 ||

                response.data.contratoValido !== true ||

                response.data.simulado !== true

            ) {

                throw new Error(
                    'Respuesta inesperada.'
                )

            }

            detalle = 'Contrato aceptado.'

        } catch (error) {

            fallo = true

            detalle = error.message

        }


        resultados.push({

            prueba: escenario.nombre,

            resultado: fallo === escenario.debeFallar

                ? 'OK'

                : 'ERROR',

            detalle

        })

    }


    console.table(resultados)

    return resultados

}

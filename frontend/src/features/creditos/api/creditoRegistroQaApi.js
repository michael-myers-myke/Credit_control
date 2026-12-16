
import { registrarCredito } from './creditosApi'


export const registrarCreditoQA = async ({
    datos,
    idempotencyKey,
    usuarioId
}) => {

    if (!import.meta.env.DEV) {

        throw new Error(
            'Registro QA no disponible.'
        )

    }

    return registrarCredito({

        datos,

        idempotencyKey,

        usuarioId

    })

}

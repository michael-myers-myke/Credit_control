import { RECUPERACION_DISPONIBLE } from '../../../config/operaciones'

import { registrarCredito } from './creditosApi'


export const registrarCreditoQA = async ({
    datos,
    idempotencyKey,
    usuarioId
}) => {

    if (!RECUPERACION_DISPONIBLE) {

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

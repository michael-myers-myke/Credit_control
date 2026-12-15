
const ejecutarTransaccion = async (
    operacion,
    poolInyectado
) => {

    // Utilizar el pool inyectado durante las pruebas.
    // En producción, utilizar el pool real.
    const pool = poolInyectado
        ?? require('../db/pool');

    const client = await pool.connect();

    let errorRollback;

    try {

        await client.query('BEGIN');

        const resultado = await operacion(client);

        await client.query('COMMIT');

        return resultado;

    } catch (error) {

        try {

            await client.query('ROLLBACK');

        } catch (rollbackError) {

            errorRollback = rollbackError;

            console.error(
                'Error al revertir la transacción:',
                rollbackError
            );

        }

        // Conservar el error original
        throw error;

    } finally {

        // Si falla el rollback, descartar la conexión
        if (errorRollback) {

            client.release(errorRollback);

        } else {

            client.release();

        }

    }

};


module.exports = {
    ejecutarTransaccion
};

const pool = require('../db/pool');


const ejecutarTransaccion = async (operacion) => {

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

        throw error;

    } finally {

        client.release(errorRollback);

    }
};


module.exports = {
    ejecutarTransaccion
};
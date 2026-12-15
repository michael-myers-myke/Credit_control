
const test = require('node:test');
const assert = require('node:assert/strict');

const {
    ejecutarTransaccion
} = require('../../utils/transacciones');


// Crear pool simulado
const crearPoolSimulado = ({
    errorRollback
} = {}) => {

    const llamadas = [];
    const liberaciones = [];

    const client = {

        query: async (sql) => {

            llamadas.push(sql);

            if (
                sql === 'ROLLBACK' &&
                errorRollback
            ) {
                throw errorRollback;
            }

        },

        release: (...args) => {

            liberaciones.push(args);

        }

    };

    const pool = {

        connect: async () => client

    };

    return {
        pool,
        client,
        llamadas,
        liberaciones
    };

};


// Transacción exitosa
test(
    'confirma la transacción y libera la conexión',
    async () => {

        const mock = crearPoolSimulado();

        const resultado = await ejecutarTransaccion(
            async (client) => {

                assert.equal(
                    client,
                    mock.client
                );

                await client.query('OPERACION');

                return { id: 1 };

            },
            mock.pool
        );

        assert.deepEqual(
            resultado,
            { id: 1 }
        );

        assert.deepEqual(
            mock.llamadas,
            [
                'BEGIN',
                'OPERACION',
                'COMMIT'
            ]
        );

        assert.deepEqual(
            mock.liberaciones,
            [[]]
        );

    }
);


// Error de negocio
test(
    'revierte la transacción y conserva el error original',
    async () => {

        const mock = crearPoolSimulado();

        const errorOriginal =
            new Error('Error de operación');

        await assert.rejects(
            ejecutarTransaccion(
                async () => {

                    throw errorOriginal;

                },
                mock.pool
            ),
            (error) => error === errorOriginal
        );

        assert.deepEqual(
            mock.llamadas,
            [
                'BEGIN',
                'ROLLBACK'
            ]
        );

        assert.deepEqual(
            mock.liberaciones,
            [[]]
        );

    }
);


// Fallo del propio rollback
test(
    'conserva el error original y descarta la conexión si falla el rollback',
    async () => {

        const errorOriginal =
            new Error('Error de operación');

        const errorRollback =
            new Error('Error simulado de rollback');

        const mock = crearPoolSimulado({
            errorRollback
        });

        await assert.rejects(
            ejecutarTransaccion(
                async () => {

                    throw errorOriginal;

                },
                mock.pool
            ),
            (error) => error === errorOriginal
        );

        assert.deepEqual(
            mock.llamadas,
            [
                'BEGIN',
                'ROLLBACK'
            ]
        );

        assert.deepEqual(
            mock.liberaciones,
            [[errorRollback]]
        );

    }
);

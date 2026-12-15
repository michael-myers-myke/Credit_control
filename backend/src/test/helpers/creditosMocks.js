
const { mock } = require('node:test');

const crearMocksAnulacion = () => {

    // 1. Cliente de PostgreSQL simulado
    const client = {

        query: mock.fn(async () => ({
            rows: []
        })),

        release: mock.fn()

    };

    // 2. Pool simulado
    const pool = {
        connect: mock.fn(async () => client)
    };


    // 3. Datos ficticios para las pruebas

    const usuario = {
        id: 4,
        rol: 'admin',
        activo: true
    };

    const ruta = {
        id: 4,
        activa: false,
        cobrador_id: 9
    };

    const credito = {
        id: 999,
        ruta_id: 4,
        cliente_id: 4,
        estado: 'activo',
        monto: '100000.00',
        fecha_desembolso: '2026-12-14'
    };


    // 4. Modelo de usuarios simulado

    const userModel = {

        obtenerUsuarioParaActualizar:
            mock.fn(async () => usuario)

    };


    // 5. Modelo de rutas simulado

    const rutasModel = {

        obtenerRutaParaActualizar:
            mock.fn(async () => ruta)

    };


    // 6. Modelo de créditos simulado

    const creditosModel = {

        obtenerRutaDeCredito:
            mock.fn(async () => ({
                id: credito.id,
                ruta_id: credito.ruta_id
            })),

        obtenerCreditoParaActualizar:
            mock.fn(async () => credito),

        tienePagosAsociados:
            mock.fn(async () => false),

        anularCredito:
            mock.fn(async () => {
                throw new Error(
                    'No debería ejecutarse anularCredito'
                );
            })

    };


    // 7. Modelo de cierres simulado

    const cierresModel = {

        existenCierresDesdeFecha:
            mock.fn(async () => false)

    };


    // 8. Modelo de caja simulado

    const cajaModel = {

        obtenerDevolucionPorCredito:
            mock.fn(async () => null),

        registrarDevolucionCredito:
            mock.fn(async () => {
                throw new Error(
                    'No debería registrarse una devolución'
                );
            })

    };


    // 9. Fecha de operación simulada

    const fechas = {

        hoyColombia:
            mock.fn(() => '2026-12-14')

    };


    // 10. Construir las dependencias del servicio

    const dependencias = {
        pool,
        ...userModel,
        ...rutasModel,
        ...creditosModel,
        ...cierresModel,
        ...cajaModel,
        ...fechas
    };


    // 11. Retornar mocks y dependencias

    return {
        client,
        pool,
        usuario,
        ruta,
        credito,
        userModel,
        rutasModel,
        creditosModel,
        cierresModel,
        cajaModel,
        fechas,
        dependencias
    };

};


module.exports = {
    crearMocksAnulacion
};

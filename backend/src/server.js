const dotenv = require('dotenv');
dotenv.config();

console.log('Configuración del servidor:', {
    NODE_ENV: process.env.NODE_ENV,
    GASTOS_REGISTRO_QA: process.env.GASTOS_REGISTRO_QA,
    DB_NAME: process.env.DB_NAME
});

const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
    console.log(`Servidor corriendo en el puerto ${port}`);
});
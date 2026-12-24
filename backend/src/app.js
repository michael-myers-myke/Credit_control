
const express = require('express');
const cors = require('cors');
const userRoutes = require('./routes/user.routes');
const authRoutes = require('./routes/auth.routes');
const ciudadesRouter = require('./routes/ciudades.routes');
const rutasRouter = require('./routes/rutas.routes');
const clientesRouter = require('./routes/clientes.routes');
const creditosRoutes = require('./routes/creditos.routes');
const pagosRouter = require('./routes/pagos.routes');
const gastosRouter = require('./routes/gastos.routes');
const cajaRouter = require('./routes/caja.routes');
const cierresRouter = require('./routes/cierres.routes');
const dashboardRouter = require('./routes/dashboard.routes');


const app = express();

const { opcionesServidor } = require('./produccion');
app.disable('x-powered-by');
app.use(cors(opcionesServidor()));
app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});
app.use(express.json());


app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ciudades', ciudadesRouter);
app.use('/api/rutas', rutasRouter);
app.use('/api/clientes', clientesRouter);
app.use('/api/creditos', creditosRoutes);
app.use('/api/pagos', pagosRouter);
app.use('/api/gastos', gastosRouter);
app.use('/api/caja', cajaRouter);
app.use('/api/cierres', cierresRouter);
app.use('/api/dashboard', dashboardRouter);






module.exports = app;
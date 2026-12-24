# Prueba previa al despliegue

Usa un entorno aislado con HTTPS y una copia sin datos personales. Mantén las credenciales en el gestor de secretos del proveedor. No copies el archivo de entorno de desarrollo.

## API

Configura NODE_ENV=production y OPERACIONES_PRODUCCION=true. Desactiva PAGOS_REGISTRO_QA y GASTOS_REGISTRO_QA. Asigna FRONTEND_ORIGIN al origen web exacto, por ejemplo https://app.example.org, sin barra final. Genera JWT_SECRET con al menos 32 bytes aleatorios. Configura DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME para PostgreSQL. Si el proveedor exige TLS, configura la CA de confianza y PGSSLMODE=verify-full. El proveedor puede asignar PORT.

En backend ejecuta `npm ci --omit=dev` y `npm start`. Para recarga automática local usa `npm run dev`.

## Sitio

En el entorno de compilación define VITE_OPERACIONES_PRODUCCION=true y VITE_API_URL=/api si hay un proxy de mismo origen, o una dirección como https://api.example.org/api. Desactiva las opciones de QA y demo. Las variables VITE_ son públicas. En frontend ejecuta `npm ci` y `npm run build`. Publica dist con redirección de rutas de la aplicación a index.html y excluye /api de esa redirección.

## Antes de admitir datos reales

1. Verifica la estructura de PostgreSQL, restricciones, índices y acceso del administrador. El repositorio no incluye una migración completa para una base vacía.
2. Prueba una copia de seguridad y su restauración en otra base.
3. Con datos ficticios comprueba los permisos de administrador y cobrador, crédito, abono, reintento sin duplicar, gasto y cierre. Concilia Caja con Dashboard.
4. Conserva la versión anterior y una copia previa a cada cambio de esquema. Si falla la conciliación, detén las escrituras y revisa los movimientos antes de restaurar datos.

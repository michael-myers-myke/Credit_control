# Prueba previa al despliegue

Usa un entorno aislado con HTTPS y una copia sin datos personales. Mantén las credenciales en el gestor de secretos del proveedor. No copies el archivo de entorno de desarrollo.

## API

Configura NODE_ENV=production y OPERACIONES_PRODUCCION=true. Desactiva PAGOS_REGISTRO_QA y GASTOS_REGISTRO_QA. Asigna FRONTEND_ORIGIN al origen web exacto, por ejemplo https://app.example.org, sin barra final. Genera JWT_SECRET con al menos 32 bytes aleatorios. Configura DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME para PostgreSQL. Si el proveedor exige TLS, configura la CA de confianza y PGSSLMODE=verify-full. El proveedor puede asignar PORT.

En backend ejecuta `npm ci --omit=dev` y `npm start`. Para recarga automática local usa `npm run dev`.

## Sitio

En el entorno de compilación define VITE_OPERACIONES_PRODUCCION=true y VITE_API_URL=/api si hay un proxy de mismo origen, o una dirección como https://api.example.org/api. Desactiva las opciones de QA y demo. Las variables VITE_ son públicas. En frontend ejecuta `npm ci` y `npm run build`. Publica dist con redirección de rutas de la aplicación a index.html y excluye /api de esa redirección.

## Inicializar una base vacía

Usa PostgreSQL 17 o posterior. El archivo `backend/db/schema.sql` contiene solo la estructura inicial. No incluye datos, usuarios de aplicación, permisos de conexión ni la tabla de autorización de pruebas. No lo ejecutes sobre una base existente.

Para ensayar en PowerShell desde la raíz del repositorio, crea una base local con nombre nuevo. Si falla algún comando, detente.

```powershell
$base = "cc_ensayo_$(Get-Date -Format yyyyMMddHHmmss)"
createdb -U postgres -T template0 -E UTF8 $base
if ($LASTEXITCODE -ne 0) { throw "No se creó la base nueva" }
psql -X -U postgres -d $base -v ON_ERROR_STOP=1 --single-transaction -f backend/db/schema.sql
if ($LASTEXITCODE -ne 0) { throw "Falló la restauración" }
psql -X -U postgres -d $base -c "SELECT current_database(), count(*) AS tablas FROM pg_tables WHERE schemaname='public';"
```

El resultado esperado es 13 tablas. La restauración se ejecuta en una transacción para evitar una instalación parcial. En la nube usa la conexión y el rol de migración del proveedor. Mantén las pruebas de integración en una base de QA separada.

## Antes de admitir datos reales

1. Verifica la estructura de PostgreSQL, restricciones, índices y acceso del administrador. La aplicación necesita un administrador inicial antes del primer inicio de sesión.
2. Prueba una copia de seguridad y su restauración en otra base.
3. Con datos ficticios comprueba los permisos de administrador y cobrador, crédito, abono, reintento sin duplicar, gasto y cierre. Concilia Caja con Dashboard.
4. Conserva la versión anterior y una copia previa a cada cambio de esquema. Si falla la conciliación, detén las escrituras y revisa los movimientos antes de restaurar datos.

## Render y Cloudflare Pages

1. Reserva el nombre del proyecto de Pages y confirma el origen HTTPS definitivo. Para la compilación inicial sin API, espera a tener la dirección de Render antes de iniciar sesión.
2. En Render revisa el Blueprint `render.yaml` de la rama `develop`, la región y el importe total antes de aprobar. FRONTEND_ORIGIN debe coincidir exactamente con el origen de Pages. El plan usa PostgreSQL privado y un servicio de pago. Los despliegues automáticos de la API quedan desactivados.
3. El paso previo al despliegue ejecuta `backend/scripts/inicializarProduccion.js`. Aplica el esquema solo si no hay tablas públicas. En despliegues posteriores compara los nombres de las tablas, sin migrar columnas ni sustituir respaldos. No ejecutes además la restauración manual.
4. En Pages usa la raíz `frontend`, rama `develop`, compilación `npm run build`, salida `dist` y Node 24. Define las dos variables VITE de producción indicadas arriba solo para producción. Usa la URL pública HTTPS de la API con /api al final. Desactiva publicaciones automáticas si quieres revisar cada versión antes de publicarla.
5. Verifica que /login se abre al recargar y que /manifest.webmanifest devuelve JSON. En Android instala desde Chrome y en iPhone usa Compartir y Añadir a pantalla de inicio en Safari. El servicio de instalación no guarda solicitudes financieras. Comprueba el acceso del administrador inicial antes de invitar a otros usuarios.

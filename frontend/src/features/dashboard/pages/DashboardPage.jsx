import { useAuth } from '../../../hooks/useAuth'
import { Button, Card, Badge } from '../../../components/ui'

export const DashboardPage = () => {

    const { usuario, logout } = useAuth()

    return (
        <main className="min-h-screen p-6">

            <Card className="max-w-xl mx-auto">

                <h1 className="text-2xl font-bold">
                    Bienvenido, {usuario?.nombre}
                </h1>

                <p className="text-muted mt-2">
                    Has iniciado sesión correctamente.
                </p>

                <div className="space-y-3 my-6">

                    <p>
                        ID: {usuario?.id}
                    </p>

                    <p>
                        Correo: {usuario?.email}
                    </p>

                    <p>
                        Rol: <Badge variant="info">
                            {usuario?.rol}
                        </Badge>
                    </p>

                    <p>
                        Estado: <Badge
                            variant={usuario?.activo ? 'success' : 'danger'}
                        >
                            {usuario?.activo ? 'Activo' : 'Inactivo'}
                        </Badge>
                    </p>

                </div>

                <Button
                    variant="danger"
                    onClick={logout}
                >
                    Cerrar sesión
                </Button>

            </Card>

        </main>
    )
}
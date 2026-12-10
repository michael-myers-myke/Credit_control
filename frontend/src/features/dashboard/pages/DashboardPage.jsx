
import { useAuth } from '../../../hooks/useAuth'
import { Card } from '../../../components/ui'

export const DashboardPage = () => {

  const { usuario } = useAuth()

  return (
    <div className="space-y-6">

      <div>

        <h1 className="text-3xl font-bold text-text">
          Dashboard
        </h1>

        <p className="text-muted mt-2">
          Bienvenido, {usuario?.nombre}.
          Aquí podrás consultar tus operaciones.
        </p>

      </div>

      <Card>

        <h2 className="text-xl font-semibold">
          Resumen general
        </h2>

        <p className="text-muted mt-2">
          Próximamente visualizaremos las estadísticas
          de Credit Control.
        </p>

      </Card>

    </div>
  )
}


import { useAuth } from '../../../hooks/useAuth'

import { Card } from '../../../components/ui'

import { PageHeader } from
  '../../../components/common/PageHeader'

export const DashboardPage = () => {

  const { usuario } = useAuth()

  return (
    <div className="space-y-6">

      <PageHeader
        title="Dashboard"
        description={
          `Bienvenido, ${usuario?.nombre}.
          Aquí podrás consultar tus operaciones.`
        }
      />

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

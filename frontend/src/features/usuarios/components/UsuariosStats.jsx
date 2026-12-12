
import { Users, UserCheck, UserX } from 'lucide-react'

import { Card } from '../../../components/ui'

export const UsuariosStats = ({ usuarios = [] }) => {

  const total = usuarios.length

  const activos = usuarios.filter(
    usuario => usuario.activo === true
  ).length

  const inactivos = usuarios.filter(
    usuario => usuario.activo === false
  ).length

  const stats = [
    {
      title: 'Total usuarios',
      value: total,
      icon: Users,
      color: 'text-primary bg-primary/10'
    },
    {
      title: 'Usuarios activos',
      value: activos,
      icon: UserCheck,
      color: 'text-green-700 bg-green-100'
    },
    {
      title: 'Usuarios inactivos',
      value: inactivos,
      icon: UserX,
      color: 'text-muted bg-background'
    }
  ]

  return (
    <div className="
      grid grid-cols-1
      sm:grid-cols-2 lg:grid-cols-3
      gap-4
    ">

      {stats.map(stat => {

        const Icon = stat.icon

        return (
          <Card key={stat.title}>

            <div className="flex items-center gap-4">

              <div className={`
                size-12 rounded-xl shrink-0
                flex items-center justify-center
                ${stat.color}
              `}>
                <Icon size={24} />
              </div>

              <div>

                <p className="text-sm text-muted">
                  {stat.title}
                </p>

                <p className="text-2xl font-bold text-text mt-1">
                  {stat.value}
                </p>

              </div>

            </div>

          </Card>
        )
      })}

    </div>
  )
}

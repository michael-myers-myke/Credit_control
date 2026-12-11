
import { Construction } from 'lucide-react'

import { Card, Badge } from '../ui'
import { PageHeader } from './PageHeader'

export const ModulePlaceholder = ({
  title,
  description,
  icon: Icon = Construction
}) => {

  return (
    <div className="space-y-6">

      <PageHeader
        title={title}
        description={description}
      />

      <Card>

        <div className="
          flex flex-col items-center
          justify-center text-center
          min-h-72 py-10 px-4
        ">

          <div className="
            size-16 rounded-2xl
            bg-primary/10 text-primary
            flex items-center justify-center
            mb-5
          ">

            <Icon size={30} />

          </div>

          <h2 className="
            text-xl font-semibold text-text
          ">
            Módulo de {title.toLowerCase()}
          </h2>

          <p className="
            text-muted mt-2 mb-5
            max-w-sm
          ">
            Estamos preparando las funcionalidades
            de este módulo.
          </p>

          <Badge variant="warning">
            En desarrollo
          </Badge>

        </div>

      </Card>

    </div>
  )
}

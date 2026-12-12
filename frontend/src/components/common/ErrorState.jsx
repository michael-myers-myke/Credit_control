
import { AlertCircle, RefreshCw } from 'lucide-react'

import { Button, Card } from '../ui'

export const ErrorState = ({

  title = 'No pudimos cargar la información',

  description = 'Ha ocurrido un error inesperado.',

  onRetry,

  isRetrying = false

}) => {

  return (

    <Card className="flex flex-col items-center text-center py-12">

      <div className="
        size-14 rounded-2xl
        bg-danger/10 text-danger
        flex items-center justify-center
        mb-4
      ">

        <AlertCircle size={28} />

      </div>

      <h3 className="font-semibold text-text">
        {title}
      </h3>

      <p className="text-sm text-muted mt-2 max-w-md">
        {description}
      </p>

      {onRetry && (

        <div className="mt-5">

          <Button
            variant="secondary"
            onClick={onRetry}
            disabled={isRetrying}
          >

            <RefreshCw
              size={17}
              className={isRetrying ? 'animate-spin' : ''}
            />

            Reintentar

          </Button>

        </div>

      )}

    </Card>

  )
}

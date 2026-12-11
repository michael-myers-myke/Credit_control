
import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Button } from '../components/ui'

export const ForbiddenPage = () => {

  const navigate = useNavigate()

  return (
    <div className="
      min-h-[65vh]
      flex flex-col
      items-center justify-center
      text-center px-4
    ">

      <div className="
        size-20 rounded-2xl
        bg-amber-100 text-amber-700
        flex items-center justify-center
        mb-6
      ">
        <ShieldAlert size={40} />
      </div>

      <p className="text-primary font-semibold mb-2">
        Error 403
      </p>

      <h1 className="text-3xl font-bold text-text">
        Acceso denegado
      </h1>

      <p className="text-muted max-w-md mt-3 mb-6">
        Tu cuenta no tiene los permisos necesarios
        para acceder a esta sección.
      </p>

      <Button
        onClick={() => navigate('/dashboard')}
      >
        <ArrowLeft size={18} />
        Volver al Dashboard
      </Button>

    </div>
  )
}

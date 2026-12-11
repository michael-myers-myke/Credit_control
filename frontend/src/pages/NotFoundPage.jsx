
import { FileQuestion, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Button } from '../components/ui'

export const NotFoundPage = () => {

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
        bg-primary/10 text-primary
        flex items-center justify-center
        mb-6
      ">
        <FileQuestion size={40} />
      </div>

      <p className="text-primary font-semibold mb-2">
        Error 404
      </p>

      <h1 className="text-3xl font-bold text-text">
        Página no encontrada
      </h1>

      <p className="text-muted max-w-md mt-3 mb-6">
        La página que estás buscando no existe
        o ya no está disponible.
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

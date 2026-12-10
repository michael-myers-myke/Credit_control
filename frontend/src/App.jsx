import { useState } from 'react'
import { Mail, Lock, Plus, Coins } from 'lucide-react'

import {
  Button,
  Input,
  Card,
  Badge,
  Modal
} from './components/ui'

function App() {

  const [open, setOpen] = useState(false)

  return (
    <main className="min-h-screen bg-background p-6 md:p-10">

      <div className="max-w-5xl mx-auto space-y-6">

        <header className="flex items-center gap-3">
          <Coins size={36} className="text-primary" />

          <div>
            <h1 className="text-3xl font-bold">
              Credit Control
            </h1>

            <p className="text-muted text-sm">
              Design System v1.0
            </p>
          </div>
        </header>

        {/* Botones */}

        <Card>
          <h2 className="text-lg font-semibold mb-4">
            Botones
          </h2>

          <div className="flex flex-wrap gap-3">

            <Button>
              <Plus size={18} />
              Crear cliente
            </Button>

            <Button variant="secondary">
              Cancelar
            </Button>

            <Button variant="danger">
              Eliminar
            </Button>

            <Button variant="ghost">
              Ver detalles
            </Button>

            <Button loading>
              Guardando
            </Button>

            <Button disabled>
              Deshabilitado
            </Button>

          </div>
        </Card>

        {/* Inputs */}

        <Card>
          <h2 className="text-lg font-semibold mb-4">
            Formularios
          </h2>

          <div className="grid md:grid-cols-2 gap-4">

            <Input
              label="Correo electrónico"
              type="email"
              icon={Mail}
              placeholder="usuario@correo.com"
            />

            <Input
              label="Contraseña"
              type="password"
              icon={Lock}
              placeholder="Tu contraseña"
            />

            <Input
              label="Nombre completo"
              placeholder="Nombre del cliente"
              error="Este campo es obligatorio"
            />

          </div>
        </Card>

        {/* Estados */}

        <Card>
          <h2 className="text-lg font-semibold mb-4">
            Estados
          </h2>

          <div className="flex flex-wrap gap-3">
            <Badge variant="success">Pagado</Badge>
            <Badge variant="warning">Pendiente</Badge>
            <Badge variant="danger">Atrasado</Badge>
            <Badge variant="info">Activo</Badge>
            <Badge>Cancelado</Badge>
          </div>
        </Card>

        {/* Tarjetas */}

        <div className="grid md:grid-cols-3 gap-4">

          <Card>
            <p className="text-muted text-sm">
              Total cobrado
            </p>
            <h2 className="text-2xl font-bold mt-2">
              $246.000
            </h2>
          </Card>

          <Card>
            <p className="text-muted text-sm">
              Clientes
            </p>
            <h2 className="text-2xl font-bold mt-2">
              16
            </h2>
          </Card>

          <Card>
            <p className="text-muted text-sm">
              Total gastos
            </p>
            <h2 className="text-2xl font-bold mt-2">
              $23.000
            </h2>
          </Card>

        </div>

        {/* Modal */}

        <Card>
          <h2 className="text-lg font-semibold mb-4">
            Modales
          </h2>

          <Button onClick={() => setOpen(true)}>
            Abrir modal
          </Button>
        </Card>

        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Confirmar acción"
        >
          <p className="text-muted mb-5">
            Este es nuestro modal reutilizable.
          </p>

          <div className="flex justify-end gap-3">

            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>

            <Button onClick={() => setOpen(false)}>
              Aceptar
            </Button>

          </div>
        </Modal>

      </div>

    </main>
  )
}

export default App
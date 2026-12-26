import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { isInstalled, requestInstall } from '../../../install'

export function InstallButton() {
  const [hidden, setHidden] = useState(isInstalled)
  const [busy, setBusy] = useState(false)
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const hide = () => setHidden(true)
    window.addEventListener('appinstalled', hide)
    return () => window.removeEventListener('appinstalled', hide)
  }, [])

  if (hidden) return null

  async function install() {
    setBusy(true)
    const result = await requestInstall()
    setBusy(false)
    setHelp(result === 'unavailable')
    if (result === 'accepted') setHidden(true)
  }

  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  return (
    <div className="mt-3 lg:pointer-fine:hidden">
      <button
        type="button"
        disabled={busy}
        onClick={install}
        className="flex w-full min-h-11 items-center justify-center gap-2 rounded-control border border-border text-sm font-semibold text-primary hover:bg-background"
      >
        <Download size={18} aria-hidden="true" />
        Instalar aplicación
      </button>
      {help && (
        <div role="status" className="mt-3 rounded-control bg-background p-3 text-sm text-text">
          {ios ? (
            <p>Abre esta página en Safari. Toca Compartir → Agregar a inicio → Agregar.</p>
          ) : (
            <p>El navegador aún no ofrece la instalación directa. Abre esta página en una pestaña normal de Chrome y toca ⋮ → Agregar a la pantalla principal → Instalar. Si solo aparece «Crear acceso directo», puedes usarlo para abrir la web.</p>
          )}
          <p className="mt-2">Busca también «Ajustes cd» entre tus aplicaciones. Es el nombre de Credit Control al instalarse.</p>
        </div>
      )}
    </div>
  )
}

import { useId, useState } from 'react'

import {
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react'


// ==========================================
// Panel responsive de filtros
// ==========================================

export default function PanelFiltros({
  aplicar,
  children,
}) {
  const [abierto, abrir] = useState(false)

  const id = useId()


  // ========================================
  // Cerrar panel y recuperar el foco
  // ========================================

  function cerrar() {
    abrir(false)

    const boton = document.getElementById(
      id + '-boton',
    )

    if (boton?.getClientRects().length) {
      boton.focus()
    }
  }


  // ========================================
  // Confirmar filtros
  // ========================================

  function confirmar(...args) {
    const resultado = aplicar(...args)

    if (resultado !== false) {
      cerrar()
    }

    return resultado
  }


  // ========================================
  // Renderizado
  // ========================================

  return (
    <div className="min-w-0">

      {/* Botón exclusivo de dispositivos móviles */}

      <button
        id={id + '-boton'}
        type="button"
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => abrir(!abierto)}
        className="
          flex min-h-12 w-full
          items-center gap-3
          rounded-xl border border-slate-200
          bg-white px-4
          text-sm font-semibold
          shadow-sm
          focus-visible:outline-indigo-600
          md:hidden
        "
      >
        <SlidersHorizontal
          size={18}
          aria-hidden="true"
          className="text-indigo-700"
        />

        Filtros del dashboard

        <ChevronDown
          size={18}
          aria-hidden="true"
          className={
            abierto
              ? 'ml-auto rotate-180'
              : 'ml-auto'
          }
        />
      </button>


      {/* Formulario de filtros */}

      <div
        id={id}
        className={
          abierto
            ? 'mt-3 md:mt-0'
            : 'hidden md:block'
        }
      >
        {children(confirmar)}
      </div>

    </div>
  )
}
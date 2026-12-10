
import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'

import { UserMenu } from './UserMenu'
import { navigation } from '../../config/navigation'

export const Header = ({
  onOpenSidebar,
  isSidebarOpen
}) => {

  const { pathname } = useLocation()

  // Obtener todas las opciones de navegación
  const navigationItems = navigation.flatMap(
    group => group.items
  )

  // Identificar la página actual
  const currentPage = navigationItems.find(item =>
    pathname === item.path ||
    pathname.startsWith(`${item.path}/`)
  )

  return (
    <header className="
      h-18 shrink-0
      flex items-center justify-between
      gap-4 px-4 sm:px-6
      bg-surface
      border-b border-border
      relative z-20
    ">

      {/* Sección izquierda */}
      <div className="flex items-center gap-4 min-w-0">

        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Abrir menú de navegación"
          aria-expanded={isSidebarOpen}
          aria-controls="mobile-sidebar"
          className="
            lg:hidden
            p-2 rounded-control
            text-muted hover:bg-slate-100
            transition-colors
          "
        >
          <Menu size={24} />
        </button>

        <div className="min-w-0">

          <p className="hidden sm:block text-xs text-muted">
            Panel administrativo
          </p>

          <h2 className="
            text-base font-semibold
            text-text truncate
          ">
            {currentPage?.label || 'Credit Control'}
          </h2>

        </div>

      </div>

      {/* Sección derecha */}
      <UserMenu />

    </header>
  )
}


import { LogOut, X } from 'lucide-react'

import { navigation } from '../../config/navigation'
import { useAuth } from '../../hooks/useAuth'
import { SidebarGroup } from './SidebarGroup'

import logo from '../../assets/images/logo.png'

export const Sidebar = ({ onClose }) => {

    const { usuario, logout } = useAuth()

    return (
        <aside className="
            flex flex-col
            w-64 max-w-full h-full min-h-0
          bg-primary-dark text-white
            shrink-0
            ">

            {/* Identidad visual */}
            <div className="
                flex items-center gap-3
                px-5 py-5 shrink-0
                border-b border-white/10
            ">

                <img
                    src={logo}
                    alt=""
                    className="size-10 object-contain"
                />

                <div className="flex-1">
                    <h2 className="font-bold text-lg">
                        Credit Control
                    </h2>

                    <p className="text-xs text-slate-400">
                        Panel administrativo
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar menú"
                    className="lg:hidden text-slate-300"
                >
                    <X size={20} />
                </button>

            </div>

            {/* Menú de navegación */}
            <nav
            aria-label="Navegación principal"
            className="
            flex-1 min-h-0
            overflow-y-auto
            px-3 py-4
            space-y-5
            ">

                {navigation.map(group => {

                    const allowedItems = group.items.filter(item =>
                        !item.roles ||
                        item.roles.includes(usuario?.rol)
                    )

                    return (
                        <SidebarGroup
                            key={group.title}
                            title={group.title}
                            items={allowedItems}
                            onNavigate={onClose}
                        />
                    )
                })}

            </nav>

            {/* Cerrar sesión */}
            <div className="
            p-3 shrink-0
            border-t border-white/10
            ">

                <button
                    type="button"
                    onClick={logout}
                    className="
            flex items-center gap-3
            w-full px-4 py-3
            rounded-control
            text-sm font-medium
            text-slate-300
            hover:bg-red-500/10
            hover:text-red-300
            transition-colors
          "
                >
                    <LogOut size={20} />

                    Cerrar sesión

                </button>

            </div>

        </aside>
    )
}

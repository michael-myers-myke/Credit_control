
import { NavLink } from 'react-router-dom'

export const SidebarItem = ({ item, onNavigate }) => {

    const { label, path, icon: Icon } = item

    return (
        <NavLink
            to={path}
            onClick={onNavigate}
            className={({ isActive }) => `
        flex items-center gap-3
        px-4 py-3 rounded-control
        text-sm font-medium
        transition-colors duration-200
        ${isActive
                    ? 'bg-primary text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }
      `}
        >
            <Icon size={20} className="shrink-0" />

            <span>{label}</span>

        </NavLink>
    )
}

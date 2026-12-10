
import { SidebarItem } from './SidebarItem'

export const SidebarGroup = ({
    title,
    items,
    onNavigate
}) => {

    if (!items.length) return null

    return (
        <div className="space-y-1">

            <h3 className="
        px-4 mb-3
        text-xs font-semibold
        uppercase tracking-wider
        text-slate-400
      ">
                {title}
            </h3>

            {items.map(item => (
                <SidebarItem
                    key={item.path}
                    item={item}
                    onNavigate={onNavigate}
                />
            ))}

        </div>
    )
}

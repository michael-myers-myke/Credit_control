import { Clock, History } from 'lucide-react'


export const PagosTabs = ({
    activeTab,
    onChange
}) => {

    const tabs = [

        {
            value: 'pendientes',
            label: 'Cuotas pendientes',
            icon: Clock
        },

        {
            value: 'historial',
            label: 'Historial de pagos',
            icon: History
        }

    ]


    return (

        <nav
            aria-label="Secciones de pagos"
            className="
                flex gap-5
                border-b border-border
                px-4 overflow-x-auto
            "
        >

            {tabs.map(tab => {

                const Icon = tab.icon

                const active = activeTab === tab.value

                return (

                    <button
                        key={tab.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(tab.value)}
                        className={`
                            flex items-center gap-2
                            py-4 text-sm font-medium
                            whitespace-nowrap
                            border-b-2 transition-colors

                            ${active
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted hover:text-text'
                            }
                        `}
                    >

                        <Icon
                            size={17}
                            aria-hidden="true"
                        />

                        {tab.label}

                    </button>

                )

            })}

        </nav>

    )

}
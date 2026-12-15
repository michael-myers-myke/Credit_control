
import {
    Users,
    CircleCheck,
    CirclePause
} from 'lucide-react'

import { Card } from '../../../components/ui'


export const ClientesStats = ({ clientes = [] }) => {

    const total = clientes.length

    const enRutasActivas = clientes.filter(
        cliente => cliente.ruta_activa === true
    ).length

    const enRutasInactivas = clientes.filter(
        cliente => cliente.ruta_activa === false
    ).length


    const stats = [
        {
            title: 'Total clientes',
            value: total,
            icon: Users,
            color: 'text-primary bg-primary/10'
        },
        {
            title: 'En rutas activas',
            value: enRutasActivas,
            icon: CircleCheck,
            color: 'text-success bg-success/10'
        },
        {
            title: 'En rutas inactivas',
            value: enRutasInactivas,
            icon: CirclePause,
            color: 'text-muted bg-muted/10'
        }
    ]


    return (

        <div className="
            grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            gap-4
        ">

            {stats.map(stat => {

                const Icon = stat.icon

                return (

                    <Card key={stat.title}>

                        <div className="flex items-center gap-4">

                            <div className={`
                                size-12 rounded-xl shrink-0
                                flex items-center justify-center
                                ${stat.color}
                            `}>

                                <Icon size={24} />

                            </div>

                            <div>

                                <p className="text-sm text-muted">
                                    {stat.title}
                                </p>

                                <p className="text-2xl font-bold text-text mt-1">
                                    {stat.value}
                                </p>

                            </div>

                        </div>

                    </Card>

                )

            })}

        </div>

    )

}

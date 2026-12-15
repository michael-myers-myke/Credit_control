
import {
    Route,
    CircleCheck,
    CirclePause
} from 'lucide-react'

import { Card } from '../../../components/ui'


export const RutasStats = ({ rutas = [] }) => {

    const total = rutas.length

    const activas = rutas.filter(
        ruta => ruta.activa === true
    ).length

    const inactivas = rutas.filter(
        ruta => ruta.activa === false
    ).length


    const stats = [
        {
            title: 'Total rutas',
            value: total,
            icon: Route,
            color: 'text-primary bg-primary/10'
        },
        {
            title: 'Rutas activas',
            value: activas,
            icon: CircleCheck,
            color: 'text-success bg-success/10'
        },
        {
            title: 'Rutas inactivas',
            value: inactivas,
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

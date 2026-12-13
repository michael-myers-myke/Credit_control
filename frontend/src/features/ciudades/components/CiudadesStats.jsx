
import { Building2, Globe } from 'lucide-react'

import { Card } from '../../../components/ui'


export const CiudadesStats = ({ ciudades = [] }) => {

    const total = ciudades.length

    const totalPaises = new Set(
        ciudades.map(
            ciudad => ciudad.pais.trim().toLowerCase()
        )
    ).size


    const stats = [
        {
            title: 'Total ciudades',
            value: total,
            icon: Building2,
            color: 'text-primary bg-primary/10'
        },
        {
            title: 'Países registrados',
            value: totalPaises,
            icon: Globe,
            color: 'text-primary bg-primary/10'
        }
    ]


    return (

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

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

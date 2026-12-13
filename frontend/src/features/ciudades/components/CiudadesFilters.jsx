
import { RotateCcw } from 'lucide-react'

import {
    Card,
    Button,
    SearchInput,
    Select
} from '../../../components/ui'


export const CiudadesFilters = ({
    search,
    onSearchChange,
    country,
    onCountryChange,
    countryOptions,
    onClear
}) => {

    return (

        <Card>

            <div className="
                flex flex-col xl:flex-row
                xl:items-center gap-3
            ">

                <div className="flex-1">

                    <SearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Buscar por nombre de ciudad..."
                    />

                </div>

                <div className="w-full xl:w-64">

                    <Select
                        value={country}
                        onChange={onCountryChange}
                        options={countryOptions}
                    />

                </div>

                <Button
                    variant="secondary"
                    onClick={onClear}
                >

                    <RotateCcw size={16} />

                    Limpiar

                </Button>

            </div>

        </Card>

    )

}

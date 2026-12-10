
import {
    Routes,
    Route,
    Navigate
} from 'react-router-dom'

import { LoginPage } from '../features/auth/pages/LoginPage'
import { DashboardPage } from '../features/dashboard/pages/DashboardPage'

import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'

import { DashboardLayout } from '../layouts/DashboardLayout'

export const AppRouter = () => {

    return (
        <Routes>

            {/* Rutas públicas */}
            <Route element={<PublicRoute />}>

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

            </Route>

            {/* Rutas protegidas */}
            <Route element={<ProtectedRoute />}>

                {/* Layout administrativo */}
                <Route element={<DashboardLayout />}>

                    <Route
                        path="/dashboard"
                        element={<DashboardPage />}
                    />

                </Route>

            </Route>

            {/* Ruta predeterminada */}
            <Route
                path="*"
                element={<Navigate to="/dashboard" replace />}
            />

        </Routes>
    )
}

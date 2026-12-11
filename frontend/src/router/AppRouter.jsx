
import {
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { LoginPage } from
  '../features/auth/pages/LoginPage'

import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'

import { DashboardLayout } from
  '../layouts/DashboardLayout'

import { ForbiddenPage } from
  '../pages/ForbiddenPage'

import { NotFoundPage } from
  '../pages/NotFoundPage'

import { navigationRoutes } from
  '../config/navigation'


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

        <Route element={<DashboardLayout />}>

          {/* Ruta inicial */}
          <Route
            index
            element={
              <Navigate to="/dashboard" replace />
            }
          />

          {/* Generación dinámica de rutas */}
          {navigationRoutes.map(item => {

            const Component = item.component

            return (
              <Route
                key={item.path}
                element={
                  <ProtectedRoute roles={item.roles} />
                }
              >

                <Route
                  path={item.path}
                  element={<Component />}
                />

              </Route>
            )
          })}

          {/* Acceso denegado */}
          <Route
            path="/403"
            element={<ForbiddenPage />}
          />

          {/* Página no encontrada */}
          <Route
            path="*"
            element={<NotFoundPage />}
          />

        </Route>

      </Route>

    </Routes>
  )
}

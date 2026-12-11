
import { Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'

export const ProtectedRoute = ({ roles }) => {

  const {
    isAuthenticated,
    usuario
  } = useAuth()

  // Verificar autenticación
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Verificar autorización
  if (roles && !roles.includes(usuario?.rol)) {
    return <Navigate to="/403" replace />
  }

  // Permitir el acceso
  return <Outlet />
}

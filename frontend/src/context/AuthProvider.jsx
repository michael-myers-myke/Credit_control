
import { useState, useEffect } from 'react'
import { jwtDecode } from 'jwt-decode'

import { AuthContext } from './AuthContext'
import { loginRequest } from '../features/auth/services/authService'
import { queryClient } from '../api/queryClient'

import {
  saveSession,
  getSession,
  clearSession,
  isTokenValid
} from '../utils/authStorage'

export const AuthProvider = ({ children }) => {

  // Estado inicial de la sesión
  const [session, setSession] = useState(() => {
    const storedSession = getSession()

    return isTokenValid(storedSession?.token)
      ? storedSession
      : null
  })

  // Función para iniciar sesión
  const login = async (credentials) => {

    const data = await loginRequest(credentials)

    if (!data.usuario || !isTokenValid(data.token)) {
      throw new Error('Respuesta de autenticación inválida')
    }

    const newSession = {
      token: data.token,
      usuario: data.usuario
    }


    saveSession(newSession)
    queryClient.clear()
    setSession(getSession())

    return data.usuario
  }

  // Función para cerrar sesión
  const logout = () => {
    clearSession()
    queryClient.clear()
    setSession(null)
  }

  // Escuchar sesiones rechazadas por el backend
  useEffect(() => {

    const handleUnauthorized = () => {
      clearSession()
      queryClient.clear()
      setSession(null)
    }

    window.addEventListener(
      'auth:unauthorized',
      handleUnauthorized
    )

    return () => {
      window.removeEventListener(
        'auth:unauthorized',
        handleUnauthorized
      )
    }

  }, [])

  // Cerrar sesión automáticamente cuando expire el JWT
  useEffect(() => {

    if (!session?.token) return

    const { exp } = jwtDecode(session.token)

    const remainingTime = exp * 1000 - Date.now()

    const expireSession = () => {
      clearSession()
      queryClient.clear()
      setSession(null)
    }

    const timeout = setTimeout(
      expireSession,
      Math.max(0, remainingTime)
    )

    return () => clearTimeout(timeout)

  }, [session?.token, session?.sessionId])

  // Proporcionar el contexto de autenticación
  return (
    <AuthContext.Provider
      value={{
        usuario: session?.usuario ?? null,
        token: session?.token ?? null,
        sessionId: session?.sessionId ?? null,
        isAuthenticated: isTokenValid(session?.token),
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

import axios from 'axios'

import {
  getToken,
  clearSession,
  isTokenValid
} from '../utils/authStorage'

export const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Interceptor de peticiones
axiosClient.interceptors.request.use(
  (config) => {
    const token = getToken()

    if (
      config.url !== '/auth/login' &&
      isTokenValid(token)
    ) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Interceptor de respuestas
axiosClient.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    const isLogin = error.config?.url === '/auth/login'

    if (
      error.response?.status === 401 &&
      !isLogin
    ) {
      clearSession()

      window.dispatchEvent(
        new Event('auth:unauthorized')
      )
    }

    return Promise.reject(error)
  }
)
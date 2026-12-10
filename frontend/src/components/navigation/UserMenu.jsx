
import { useState, useEffect, useRef } from 'react'

import {
  ChevronDown,
  LogOut,
  UserRound
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'

import {
  getInitials,
  getRoleLabel
} from '../../utils/formatUser'

export const UserMenu = () => {

  const { usuario, logout } = useAuth()

  const [isOpen, setIsOpen] = useState(false)

  const menuRef = useRef(null)
  const buttonRef = useRef(null)

  // Cerrar el menú al hacer clic fuera
  useEffect(() => {

    if (!isOpen) return

    const handleClickOutside = (event) => {

      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener(
      'pointerdown',
      handleClickOutside
    )

    document.addEventListener(
      'keydown',
      handleEscape
    )

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleClickOutside
      )

      document.removeEventListener(
        'keydown',
        handleEscape
      )
    }

  }, [isOpen])

  return (
    <div ref={menuRef} className="relative">

      {/* Botón principal */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(previous => !previous)}
        aria-expanded={isOpen}
        aria-controls="user-menu"
        aria-label="Opciones de usuario"
        className="
          flex items-center gap-3
          p-2 rounded-control
          hover:bg-slate-100
          transition-colors
        "
      >

        {/* Avatar */}
        <div className="
          size-10 rounded-full
          bg-primary/10 text-primary
          flex items-center justify-center
          font-semibold shrink-0
        ">
          {getInitials(usuario?.nombre)}
        </div>

        {/* Información del usuario */}
        <div className="hidden sm:block text-left">

          <p className="text-sm font-semibold text-text">
            {usuario?.nombre}
          </p>

          <p className="text-xs text-muted">
            {getRoleLabel(usuario?.rol)}
          </p>

        </div>

        <ChevronDown
          size={16}
          className={`
            text-muted transition-transform
            ${isOpen ? 'rotate-180' : ''}
          `}
        />

      </button>

      {/* Menú desplegable */}
      {isOpen && (

        <div
          id="user-menu"
          className="
            absolute right-0 top-full mt-2
            w-64 z-50
            bg-surface border border-border
            rounded-control shadow-lg
          "
        >

          <div className="p-4 border-b border-border">

            <div className="flex items-center gap-2 mb-2">

              <UserRound
                size={16}
                className="text-muted"
              />

              <span className="text-sm font-semibold">
                Mi cuenta
              </span>

            </div>

            <p className="font-medium text-text">
              {usuario?.nombre}
            </p>

            <p className="text-sm text-muted break-all">
              {usuario?.email}
            </p>

            <p className="text-xs text-primary mt-2">
              {getRoleLabel(usuario?.rol)}
            </p>

          </div>

          <div className="p-2">

            <button
              type="button"
              onClick={logout}
              className="
                flex items-center gap-3
                w-full px-3 py-2.5
                rounded-control
                text-sm text-danger
                hover:bg-red-50
                transition-colors
              "
            >

              <LogOut size={18} />

              Cerrar sesión

            </button>

          </div>

        </div>

      )}

    </div>
  )
}

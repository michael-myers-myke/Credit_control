
import { useState, useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'

import { Sidebar } from '../components/navigation/Sidebar'
import { Header } from '../components/navigation/Header'

export const DashboardLayout = () => {

  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const dialogRef = useRef(null)

  const openSidebar = () => {
    setIsSidebarOpen(true)
  }

  const closeSidebar = () => {
    setIsSidebarOpen(false)
  }

  // Sincronizar el diálogo con el estado de React
  useEffect(() => {

    const dialog = dialogRef.current

    if (!dialog) return

    if (isSidebarOpen && !dialog.open) {
      dialog.showModal()
    }

    if (!isSidebarOpen && dialog.open) {
      dialog.close()
    }

  }, [isSidebarOpen])

  // Cerrar el menú al cambiar a escritorio
  useEffect(() => {

    const mediaQuery = window.matchMedia(
      '(min-width: 1024px)'
    )

    const handleResize = (event) => {
      if (event.matches) {
        setIsSidebarOpen(false)
      }
    }

    mediaQuery.addEventListener('change', handleResize)

    return () => {
      mediaQuery.removeEventListener('change', handleResize)
    }

  }, [])

  return (
    <div className="
      flex h-dvh overflow-hidden
      bg-slate-50
    ">

      {/* Sidebar de escritorio */}
      <div className="
        hidden lg:flex
        h-full shrink-0
      ">
        <Sidebar />
      </div>

      {/* Sidebar para dispositivos móviles */}
      <dialog
        ref={dialogRef}
        id="mobile-sidebar"
        aria-label="Menú de navegación"
        onClose={closeSidebar}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeSidebar()
          }
        }}
        className="
          fixed inset-y-0 left-0
          m-0 p-0 border-0
          h-dvh max-h-none
          w-64 max-w-[85vw]
          bg-primary-dark
          backdrop:bg-slate-950/50
        "
      >

        <div className="h-full w-full">

          <Sidebar onClose={closeSidebar} />

        </div>

      </dialog>

      {/* Área principal */}
      <div className="
        flex flex-col flex-1
        min-w-0 min-h-0
      ">

        <Header
          onOpenSidebar={openSidebar}
          isSidebarOpen={isSidebarOpen}
        />

        <main className="
          flex-1 min-h-0
          overflow-y-auto
          p-4 sm:p-6
        ">

          <Outlet />

        </main>

      </div>

    </div>
  )
}

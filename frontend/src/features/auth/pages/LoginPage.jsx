import { InstallButton } from '../components/InstallButton'
import { LoginBranding } from '../components/LoginBranding'
import { LoginForm } from '../components/LoginForm'

import logo from '../../../assets/images/logo.png'

export const LoginPage = () => {
  return (
    <main className="
      min-h-screen
      grid grid-cols-1 lg:grid-cols-2
      bg-surface
    ">

      {/* Panel izquierdo */}
      <LoginBranding />

      {/* Panel derecho */}
      <section className="
        min-h-screen
        flex items-center justify-center
        px-6 py-5 sm:px-12 sm:py-12
      ">

        <div className="w-full max-w-md">

          {/* Identidad visual */}
          <div className="mb-5 sm:mb-8">

            <img
              src={logo}
              alt="Credit Control"
              className="size-14 sm:size-20 object-contain mb-3 sm:mb-6"
            />

            <h2 className="text-3xl font-bold text-text">
              Iniciar sesión
            </h2>

            <p className="text-muted mt-2 leading-relaxed">
              Ingresa tus credenciales para acceder
              a tu cuenta.
            </p>

          </div>

          {/* Formulario */}
          <LoginForm />
          <InstallButton />

          {/* Footer */}
          <footer className="
            mt-10 pt-6
            border-t border-border
            text-center text-xs text-muted
          ">
            © {new Date().getFullYear()} Credit Control.
            Todos los derechos reservados.
          </footer>

        </div>

      </section>

    </main>
  )
}
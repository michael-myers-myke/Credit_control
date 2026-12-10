import logo from '../../../assets/images/logo.png'
import mascota from '../../../assets/images/mascota.png'

export const LoginBranding = () => {
    return (
        <section className="
      hidden lg:flex
      relative overflow-hidden
      min-h-screen
      flex-col justify-between
      bg-primary-dark text-white
      p-12 xl:p-16
    ">

            {/* Elementos decorativos */}
            <div
                aria-hidden="true"
                className="
          absolute -top-32 -right-32
          size-96 rounded-full bg-white/5
        "
            />

            <div
                aria-hidden="true"
                className="
          absolute -bottom-40 -left-40
          size-120 rounded-full bg-white/5
        "
            />

            {/* Logotipo */}
            <header className="relative z-10 flex items-center gap-3">

                <img
                    src={logo}
                    alt=""
                    className="size-12 object-contain"
                />

                <span className="text-2xl font-bold">
                    Credit <span className="text-accent">Control</span>
                </span>

            </header>

            {/* Contenido principal */}
            <div className="relative z-10">

                <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
                    Bienvenido a
                    <span className="block text-accent">
                        Credit Control
                    </span>
                </h1>

                <p className="text-slate-300 mt-5 max-w-md leading-relaxed">
                    Gestiona tus clientes, créditos y operaciones
                    desde una plataforma centralizada.
                </p>

                <img
                    src={mascota}
                    alt="Mascota de Credit Control"
                    className="
            w-full max-w-sm
            max-h-80 object-contain
            mx-auto mt-8
          "
                />

            </div>

            <footer className="relative z-10 text-sm text-slate-300">
                Sistema de gestión administrativa
            </footer>

        </section>
    )
}
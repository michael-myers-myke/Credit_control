import {
  createElement as h,
} from 'react'

import {
  createRoot,
} from 'react-dom/client'

import {
  flushSync,
} from 'react-dom'

import {
  test,
  expect,
  vi,
  afterEach,
} from 'vitest'

import Panel from '../../features/dashboard/components/PanelFiltros'


// ==========================================
// Configuración
// ==========================================

let root

afterEach(() => {
  root.unmount()
})


// ==========================================
// Renderizado del componente
// ==========================================

function montar(resultado) {
  const div = document.createElement('div')

  root = createRoot(div)

  const aplicar = vi.fn(() => resultado)

  flushSync(() =>
    root.render(
      h(
        Panel,
        { aplicar },

        confirmar =>
          h(
            'button',
            {
              onClick: () =>
                confirmar({
                  rutaId: '2',
                }),
            },
            'Aplicar',
          ),
      ),
    ),
  )

  const [toggle, enviar] =
    div.querySelectorAll('button')

  return {
    toggle,
    enviar,
    aplicar,
  }
}


// ==========================================
// Simular interacción
// ==========================================

const pulsar = boton =>
  flushSync(() => boton.click())


// ==========================================
// Estado inicial
// ==========================================

test(
  'empieza plegado y mantiene visible el formulario desde md',
  () => {
    const { toggle, enviar } = montar()

    expect(
      toggle.getAttribute('aria-expanded'),
    ).toBe('false')

    expect(
      toggle.getAttribute('aria-controls'),
    ).toBe(enviar.parentElement.id)

    expect(
      enviar.parentElement.className,
    ).toContain('hidden md:block')
  },
)


// ==========================================
// Apertura y aplicación de filtros
// ==========================================

test(
  'abrir no aplica y confirmar pliega el panel',
  () => {
    const {
      toggle,
      enviar,
      aplicar,
    } = montar()

    pulsar(toggle)

    expect(aplicar).not.toHaveBeenCalled()

    expect(
      toggle.getAttribute('aria-expanded'),
    ).toBe('true')

    pulsar(enviar)

    expect(aplicar).toHaveBeenCalledWith({
      rutaId: '2',
    })

    expect(
      toggle.getAttribute('aria-expanded'),
    ).toBe('false')
  },
)


// ==========================================
// Validaciones
// ==========================================

test(
  'permanece abierto si aplicar devuelve false',
  () => {
    const {
      toggle,
      enviar,
    } = montar(false)

    pulsar(toggle)

    pulsar(enviar)

    expect(
      toggle.getAttribute('aria-expanded'),
    ).toBe('true')
  },
)
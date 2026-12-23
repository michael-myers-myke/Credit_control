import {
  useEffect,
  useState,
} from 'react'

// ==========================================
// ANIMACIÓN PROGRESIVA DEL DASHBOARD
// ==========================================

export function useAnimacionDashboard({
  duracion = 900,
  retraso = 0,
  habilitada = true,
} = {}) {
  const [progreso, setProgreso] = useState(() => {
    if (!habilitada || duracion <= 0) {
      return 1
    }

    if (typeof window === 'undefined') {
      return 1
    }

    if (
      typeof window.requestAnimationFrame !== 'function'
    ) {
      return 1
    }

    if (
      window.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      )?.matches
    ) {
      return 1
    }

    return 0
  })

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const preferencia = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    )

    if (
      typeof window.requestAnimationFrame !== 'function'
    ) {
      return
    }

    let frameId = null

    let tiempoInicial = null

    let cancelado = false

    function finalizar() {
      if (cancelado) {
        return
      }

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
      }

      setProgreso(1)
    }

    function animar(tiempo) {
      if (cancelado) {
        return
      }

      if (
        !habilitada ||
        duracion <= 0 ||
        preferencia?.matches
      ) {
        finalizar()

        return
      }

      if (tiempoInicial === null) {
        tiempoInicial = tiempo
      }

      const transcurrido =
        tiempo - tiempoInicial - Math.max(0, retraso)

      if (transcurrido < 0) {
        frameId = window.requestAnimationFrame(
          animar,
        )

        return
      }

      const avance = Math.min(
        transcurrido / duracion,
        1,
      )

      // Desaceleración progresiva

      const suavizado =
        1 - Math.pow(1 - avance, 3)

      setProgreso(suavizado)

      if (avance < 1) {
        frameId = window.requestAnimationFrame(
          animar,
        )
      }
    }

    function cambiarPreferencia(evento) {
      if (evento.matches) {
        finalizar()
      }
    }

    frameId = window.requestAnimationFrame(
      animar,
    )

    preferencia?.addEventListener?.(
      'change',
      cambiarPreferencia,
    )

    return () => {
      cancelado = true

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
      }

      preferencia?.removeEventListener?.(
        'change',
        cambiarPreferencia,
      )
    }
  }, [
    duracion,
    retraso,
    habilitada,
  ])

  return progreso
}
import {
  test,
  expect,
} from 'vitest'

import {
  createElement,
} from 'react'

import {
  renderToStaticMarkup,
} from 'react-dom/server'

import DashboardSaldo from '../../features/dashboard/components/DashboardSaldo'

import {
  formatMontoCaja,
} from '../../features/caja/utils/cajaFormatters'

// ==========================================
// PREPARACIÓN DE DATOS
// ==========================================

function ver(
  saldo,
  admin = true,
) {
  const cartera = {
    actual: {
      general: {
        capitalPendiente: '2000.00',

        saldoPendiente: saldo,
      },
    },

    anterior: {
      general: {
        saldoPendiente: '60000.00',
      },
    },
  }

  return renderToStaticMarkup(
    createElement(
      DashboardSaldo,
      {
        cartera,
        admin,
      },
    ),
  )
}

// ==========================================
// SALDO PENDIENTE
// ==========================================

test('muestra el saldo completo de ambos cortes', () => {
  const html = ver('42000.00')

  expect(html).toContain(
    formatMontoCaja(42000),
  )

  expect(html).toContain(
    formatMontoCaja(60000),
  )
})

// ==========================================
// SALDO CERO Y RESPUESTAS INEXISTENTES
// ==========================================

test('distingue cero de saldo ausente', () => {
  expect(
    ver('0.00'),
  ).toContain(
    formatMontoCaja(0),
  )

  expect(
    ver(null),
  ).toContain(
    'Saldo no disponible',
  )

  expect(
    ver(null),
  ).not.toContain(
    formatMontoCaja(2000),
  )
})

// ==========================================
// PERMISOS
// ==========================================

test('mantiene la restricción del cobrador', () => {
  expect(
    ver('42000.00', false),
  ).toBe('')
})
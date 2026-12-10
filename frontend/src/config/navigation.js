

import {
  LayoutDashboard,
  Users,
  Wallet,
  Banknote,
  Calculator,
  Receipt,
  ClipboardCheck,
  Route,
  MapPin,
  UserRoundCog
} from 'lucide-react'

export const navigation = [
  {
    title: 'General',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard
      },
      {
        label: 'Clientes',
        path: '/clientes',
        icon: Users
      },
      {
        label: 'Créditos',
        path: '/creditos',
        icon: Wallet
      },
      {
        label: 'Pagos',
        path: '/pagos',
        icon: Banknote
      }
    ]
  },
  {
    title: 'Operaciones',
    items: [
      {
        label: 'Caja',
        path: '/caja',
        icon: Calculator
      },
      {
        label: 'Gastos',
        path: '/gastos',
        icon: Receipt
      },
      {
        label: 'Cierres',
        path: '/cierres',
        icon: ClipboardCheck
      },
      {
        label: 'Rutas',
        path: '/rutas',
        icon: Route
      }
    ]
  },
  {
    title: 'Administración',
    items: [
      {
        label: 'Usuarios',
        path: '/usuarios',
        icon: UserRoundCog,
        roles: ['admin']
      },
      {
        label: 'Ciudades',
        path: '/ciudades',
        icon: MapPin,
        roles: ['admin']
      }
    ]
  }
]

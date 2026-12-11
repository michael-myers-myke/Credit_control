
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

import { ROLES, ALL_ROLES } from './roles'

// Importar las páginas
import { DashboardPage } from
  '../features/dashboard/pages/DashboardPage'

import { ClientesPage } from
  '../features/clientes/pages/ClientesPage'

import { CreditosPage } from
  '../features/creditos/pages/CreditosPage'

import { PagosPage } from
  '../features/pagos/pages/PagosPage'

import { CajaPage } from
  '../features/caja/pages/CajaPage'

import { GastosPage } from
  '../features/gastos/pages/GastosPage'

import { CierresPage } from
  '../features/cierres/pages/CierresPage'

import { RutasPage } from
  '../features/rutas/pages/RutasPage'

import { UsuariosPage } from
  '../features/usuarios/pages/UsuariosPage'

import { CiudadesPage } from
  '../features/ciudades/pages/CiudadesPage'


export const navigation = [
  {
    title: 'General',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        component: DashboardPage,
        roles: ALL_ROLES
      },
      {
        label: 'Clientes',
        path: '/clientes',
        icon: Users,
        component: ClientesPage,
        roles: ALL_ROLES
      },
      {
        label: 'Créditos',
        path: '/creditos',
        icon: Wallet,
        component: CreditosPage,
        roles: ALL_ROLES
      },
      {
        label: 'Pagos',
        path: '/pagos',
        icon: Banknote,
        component: PagosPage,
        roles: ALL_ROLES
      }
    ]
  },
  {
    title: 'Operaciones',
    items: [
      {
        label: 'Caja',
        path: '/caja',
        icon: Calculator,
        component: CajaPage,
        roles: ALL_ROLES
      },
      {
        label: 'Gastos',
        path: '/gastos',
        icon: Receipt,
        component: GastosPage,
        roles: ALL_ROLES
      },
      {
        label: 'Cierres',
        path: '/cierres',
        icon: ClipboardCheck,
        component: CierresPage,
        roles: ALL_ROLES
      },
      {
        label: 'Rutas',
        path: '/rutas',
        icon: Route,
        component: RutasPage,
        roles: ALL_ROLES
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
        component: UsuariosPage,
        roles: [ROLES.ADMIN]
      },
      {
        label: 'Ciudades',
        path: '/ciudades',
        icon: MapPin,
        component: CiudadesPage,
        roles: [ROLES.ADMIN]
      }
    ]
  }
]

// Arreglo plano de todas las rutas
export const navigationRoutes = navigation.flatMap(
  group => group.items
)

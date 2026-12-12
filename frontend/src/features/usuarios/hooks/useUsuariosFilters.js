
import { useState, useMemo } from 'react'

export const useUsuariosFilters = (usuarios = []) => {

  const [search, setSearch] = useState('')

  const [role, setRole] = useState('all')

  const [status, setStatus] = useState('all')


  const filteredUsuarios = useMemo(() => {

    const searchTerm = search.trim().toLowerCase()

    return usuarios.filter(usuario => {

      // Filtro por nombre o correo
      const matchesSearch =
        (usuario.nombre ?? '')
          .toLowerCase()
          .includes(searchTerm)
        ||
        (usuario.email ?? '')
          .toLowerCase()
          .includes(searchTerm)


      // Filtro por rol
      const matchesRole =
        role === 'all' ||
        usuario.rol === role


      // Filtro por estado
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && usuario.activo === true) ||
        (status === 'inactive' && usuario.activo === false)


      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      )

    })

  }, [usuarios, search, role, status])


  const clearFilters = () => {

    setSearch('')
    setRole('all')
    setStatus('all')

  }


  return {
    search,
    setSearch,
    role,
    setRole,
    status,
    setStatus,
    filteredUsuarios,
    clearFilters
  }

}

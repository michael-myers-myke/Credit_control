
export const getInitials = (nombre = '') => {
  return (
    nombre
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase() || 'U'
  )
}

export const getRoleLabel = (rol) => {

  const roles = {
    admin: 'Administrador',
    cobrador: 'Cobrador'
  }

  return roles[rol] || 'Usuario'
}

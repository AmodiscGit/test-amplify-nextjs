import { useContext } from 'react'
import { AuthContext } from 'src/s48/Security/context/AuthContext'

export const useAuth = () => useContext(AuthContext)

import { useAuth } from './useAuth'

// Lightweight hook to get the current authenticated user from AuthContext
export const useUser = () => {
  const auth = useAuth()
  return auth?.user ?? null
}

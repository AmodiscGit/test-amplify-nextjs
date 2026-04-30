'use client';

import { Button } from '@mui/material'
import { useAuth } from 'src/s48/Hooks/useAuth'
import { useRouter } from 'next/router'

// Reusable logout button component
export default function LogoutButton({ 
  children = 'Sign Out', 
  variant = 'contained', 
  color = 'secondary',
  sx = {},
  redirectTo = '/login',
  ...props 
}) {
  const { logout } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await logout()
      // Force navigation to login page
      router.replace(redirectTo)
    } catch (error) {
      console.error('Logout error:', error)
      // Even if logout has issues, redirect to login
      router.replace(redirectTo)
    }
  }

  return (
    <Button 
      variant={variant} 
      color={color} 
      onClick={handleLogout}
      sx={sx}
      {...props}
    >
      {children}
    </Button>
  )
}
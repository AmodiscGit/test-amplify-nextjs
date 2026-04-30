// ** React Imports
import { useEffect } from 'react'
// ** Next Import
import { useRouter } from 'next/router'
// ** Hooks Import
import { useAuth } from 'src/s48/Hooks/useAuth'
import chalk from 'chalk'

const AuthGuard = props => {
  const { children, fallback } = props
  const auth = useAuth()
  const router = useRouter()

  useEffect(
    () => {
      if (!router.isReady) return

      if (auth.user === null) {
        console.warn('AUTHGUARD: User not authenticated. Initiating redirection to /login.')
        if (router.asPath !== '/') {
          router.replace({ pathname: '/login', query: { returnUrl: router.asPath } })
        } else {
          router.replace('/login')
        }
      } else {
        console.log(chalk.bgGreenBright('AUTHGUARD: User is authenticated.'))
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router.route]
  )

  if (auth.loading || auth.user === null) {
    console.warn('AUTHGUARD: Auth is loading or user is null. Rendering fallback.', auth.loading, auth.user)
    return fallback
  }

  return <>{children}</>
}

export default AuthGuard

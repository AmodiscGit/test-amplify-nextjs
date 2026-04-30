import { createContext, useEffect, useState } from 'react'
import chalk from 'chalk'
import 'src/lib/amplify'
import { signIn, signOut, fetchAuthSession } from 'aws-amplify/auth'

import { useDispatch } from 'react-redux'
import { setAuthenticatedUser, clearAuthenticatedUser } from 'src/s48/Store/slices/securityStore'

import { Ability } from '@casl/ability'

// ** Next Import
import { useRouter } from 'next/router'

import { gqlAPIGetAbilities } from 'src/s48/Core/s48GQL/gqlAPI'
import { gqlSubscriptionWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'
import { reset } from 'numeral'
import S48NotAuthorized from 'src/s48ReactComponents/S48NotAuthorized'

// ** Defaults
const defaultProvider = {
  user: null,
  loading: true,
  ability: null,
  setAbility: () => null,
  setUser: () => null,
  setLoading: () => Boolean,
  login: () => Promise.resolve(),
  logout: () => Promise.resolve()
}
const AuthContext = createContext(defaultProvider)

const AuthProvider = ({ children }) => {
  const [signedIn, setSignedIn] = useState(null)
  const [user, setUser] = useState(defaultProvider.user)
  const [ability, setAbility] = useState(defaultProvider.ability)
  const [loading, setLoading] = useState(defaultProvider.loading)
  const [isNotAuthorized, setIsNotAuthorized] = useState(false)
  const dispatch = useDispatch()
  const router = useRouter()

  const getSafeReturnUrl = () => {
    const raw = router?.query?.returnUrl
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value !== 'string') return null
    // Prevent open redirects by allowing only in-app relative paths.
    if (!value.startsWith('/') || value.startsWith('//')) return null
    return value
  }

  useEffect(() => {
    const initAuth = async () => {
      console.log(chalk.bgGreenBright('AUTHCONTEXT: initAuth useEffect'))
      setLoading(true)
      let session = null
      try {
        session = await fetchAuthSession()
        console.log(chalk.bgMagentaBright('AUTHCONTEXT: fetchAuthSession result:'), {
          hasSession: !!session,
          hasCredentials: !!session?.credentials,
          hasTokens: !!session?.tokens,
          hasAccessToken: !!session?.tokens?.accessToken,
          hasIdToken: !!session?.tokens?.idToken,
        })
      } catch (error) {
        console.log('AUTHCONTEXT: fetchAuthSession failed (user not authenticated):', {
          errorName: error.name,
          errorMessage: error.message,
          errorCode: error.code
        })
        // This is expected when user is not logged in - not an error
        session = null
      }
      
      // Validate that we have a proper authenticated session
      const isValidSession = session && 
        session.tokens && 
        session.tokens.accessToken && 
        session.tokens.idToken &&
        session.credentials
      
      if (isValidSession) {
        const userAbilities = await gqlAPIGetAbilities({ resetCache: true })
        console.log(chalk.bgGreenBright('AUTHCONTEXT: got user abilities'), userAbilities)
        // userAbilities is assumed to be array of { action, subject }
        const abilityRules = new Ability(userAbilities)
        setAbility(abilityRules)
        
        // Check if user has ability to use VFPApp - if not, log but don't sign out
        // Fresh signups may not have VFPApp ability assigned yet, so we let page-level
        // role checks (e.g., NEXT_PUBLIC_VFP_ACCESS_ROLE) handle authorization
        const hasVFPAppAccess = abilityRules.can('use', 'VFPApp') || 
                                abilityRules.can('use', '*') || 
                                abilityRules.can('manage', 'All')
        
        if (!hasVFPAppAccess) {
          console.log(chalk.bgYellowBright('AUTHCONTEXT: User does not have VFPApp ability yet - allowing access, page-level role checks will apply'))
        }
        
        // Set user for context and redux (array for abilities in user; CASL kept separately in context)
        setUserData(session, userAbilities)
        console.log(chalk.bgGreenBright('AUTHCONTEXT: Session is valid'))
        // Only redirect from login/root pages - don't redirect if user is already on a protected page.
        // If a returnUrl exists, prefer it so deep links (e.g. /app/asinput) are restored after auth.
        if (router.route === '/' || router.route === '/login') {
          const returnUrl = getSafeReturnUrl()
          router.replace(returnUrl || '/app/PromptMaker')
        }
        setLoading(false)
      } else {
        console.log(chalk.bgGreenBright('AUTHCONTEXT: user not logged in - clearing state'))
        setLoading(false)
        setUser(null)
        dispatch(clearAuthenticatedUser())
        setAbility(new Ability())
        // Only redirect to login if user is NOT already on a public page.
        // Include returnUrl so we can navigate back to the requested protected route.
        if (router.route !== '/login' && router.route !== '/signup' && router.route !== '/forgotpassword') {
          const returnUrl = router?.asPath && router.asPath !== '/login' ? router.asPath : undefined
          if (returnUrl) {
            router.replace({ pathname: '/login', query: { returnUrl } })
          } else {
            router.replace('/login')
          }
        }
      }
    }
    initAuth()
  }, [signedIn])

  // Listen for abilities update events (from RTU middleware) and rebuild CASL ability + redux snapshot
  useEffect(() => {
    const handler = evt => {
      try {
        console.log('AUTHCONTEXT: Received s48:abilitiesUpdated event', evt.detail);
        const rules = evt?.detail?.rules
        if (!rules) {
          console.log('AUTHCONTEXT: No rules in event detail, skipping');
          return;
        }
        console.log('AUTHCONTEXT: Updating abilities with rules:', rules);
        const abilityRules = new Ability(rules)
        setAbility(abilityRules)
        // Keep redux snapshot in sync for non-React consumers
        dispatch(setAuthenticatedUser({ user, abilitiesArray: rules }))
      } catch (e) {
        console.warn('AUTHCONTEXT: failed to apply ability update event', e)
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('s48:abilitiesUpdated', handler)
      return () => window.removeEventListener('s48:abilitiesUpdated', handler)
    }
  }, [dispatch, user])

  const setUserData = (session, abilitiesArray) => {
    const userData = {
      id: session.userSub,
      aud: session.tokens.idToken.payload.aud,
      iss: session.tokens.idToken.payload.iss,
      name: session.tokens.idToken.payload.name,
      authtime: session.tokens.accessToken.payload.auth_time,
      userOrgId: '',
      avatar: '/static/media/avatar-s-11.1d46cc62.jpg',
      groups: session.tokens.idToken.payload['cognito:groups'],
      abilities: abilitiesArray,
      userName: session.tokens.idToken.payload.name,
      email: session.tokens.idToken.payload.email,
      role: ''
    }
    setUser({ ...userData })
    dispatch(setAuthenticatedUser({ user: userData, abilitiesArray }))
  }

  const handleLogin = async params => {
    console.log('handleLogin', params)
    try {
      const signInResult = await signIn({ username: params.email, password: params.password })
      console.log(chalk.bgGreenBright('signInResult'), signInResult)
      setSignedIn(!!signInResult?.isSignedIn)
    } catch (error) {
      console.log('AUTHCONTEXT: error signing in', error)
      setUser(null)
      dispatch(clearAuthenticatedUser())
      setSignedIn(false)
    }
  }

  const handleLogout = async (redirectTo = null) => {
    console.log(chalk.bgGreenBright('AUTHCONTEXT: Sign out attempt'))
    try {
      setUser(null)
      setAbility(null)
      setSignedIn(false)
      // Gracefully tear down any active GQL subscription listener
      try {
        gqlSubscriptionWorkerServiceInst?.terminateGQLSubscription?.()
      } catch (e) {
        console.warn('AUTHCONTEXT: error terminating GQL subscription on logout', e)
      }
      await signOut()
      console.log(chalk.bgGreenBright('AUTHCONTEXT: Signed out'))
      // Use hard reload to drop any in-memory singletons (including any cached GQL clients)
      if (typeof window !== 'undefined') {
        window.location.assign(redirectTo || '/login')
      } else {
        router.push(redirectTo || '/login')
      }
    } catch (error) {
      console.log('error signing out: ', error)
    }
  }

  const getAWSCredentials = async () => {
    try {
      const session = await fetchAuthSession()
      if (!session.credentials) throw new Error('User is not authenticated')
      console.log('AWS credentials:', session.credentials)
      return session.credentials
    } catch (error) {
      console.error('Error retrieving AWS credentials:', error)
      return null
    }
  }

  const values = {
    user,
    loading,
    ability,
    setUser,
    setLoading,
    login: handleLogin,
    logout: handleLogout,
    getAWSCredentials
  }

  // Show not authorized screen if user lacks VFPApp ability
  if (isNotAuthorized) {
    return <S48NotAuthorized delaySeconds={3} />
  }

  return <AuthContext.Provider value={values}>{children}</AuthContext.Provider>
}

export { AuthContext, AuthProvider }

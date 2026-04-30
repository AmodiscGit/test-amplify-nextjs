import { createContext } from 'react'
import { createContextualCan } from '@casl/react'

// Canonical AbilityContext for the app
export const AbilityContext = createContext()

// Default export is CASL's Contextual Can component bound to our AbilityContext
export default createContextualCan(AbilityContext.Consumer)

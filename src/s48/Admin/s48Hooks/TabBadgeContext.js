import React from 'react'

export const TabBadgeContext = React.createContext(null)

export const useTabBadgeContext = () => React.useContext(TabBadgeContext)

export const TabBadgeProvider = ({ value, children }) => (
  <TabBadgeContext.Provider value={value}>{children}</TabBadgeContext.Provider>
)

export default TabBadgeContext

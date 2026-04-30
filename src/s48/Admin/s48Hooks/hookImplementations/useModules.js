//ADMIN HOOK
import { useSelector, shallowEqual } from 'react-redux'

export const useModules = () => {
  // Get the entire modules state
  const modulesState = useSelector(state => state.modules, shallowEqual)

  // Get the selected module name
  const selectedModuleName = useSelector(state => state.selectedModuleName, shallowEqual)

  // Get the active module configuration
  const selectedModule = useSelector(
    state => (selectedModuleName && state.modules[selectedModuleName]) || {},
    shallowEqual
  )

  // Get the active sub-navigation ID
  const activeSubNavId = useSelector(
    state =>
      selectedModuleName && state.modules[selectedModuleName]
        ? state.modules[selectedModuleName].activeSubNavId || null
        : null,
    shallowEqual
  )

  // Get the active sub-navigation object
  const selectedSubNav = useSelector(
    state => selectedModule.subNav?.find(subNav => subNav.tid === selectedModule.activeSubNavId) || {},
    shallowEqual
  )

  // Get the sub-navigation buttons
  const subNavButtons = useSelector(state => {
    if (selectedSubNav && selectedModule && selectedModule.actionDefinitions && selectedSubNav.actions) {
      try {
        return selectedModule.actionDefinitions.filter(obj => selectedSubNav.actions.includes(obj.tid))
      } catch (error) {
        console.error(`Error trying to define sub nav actions`, error.message)
        return []
      }
    }
    return []
  }, shallowEqual)

  return { selectedModule, selectedSubNav, subNavButtons }
}

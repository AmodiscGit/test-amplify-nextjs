import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'

const reducerName = 'modules'

export const loadModule = createAsyncThunk(`${reducerName}/loadModule`, async params => {})

export const updateModule = createAsyncThunk(`${reducerName}/updateModule`, async params => {})

export const selectModule = createAsyncThunk(`${reducerName}/selectModule`, async params => {})

export const selectSubNav = createAsyncThunk(`${reducerName}/selectSubNav`, async params => {})

export const executeSubNavCounts = createAsyncThunk(`${reducerName}/executeSubNavCounts`, async params => {})

export const updateSubNavLists = createAsyncThunk(`${reducerName}/updateSubNavLists`, async params => {})

export const modules = createSlice({
  name: reducerName,
  initialState: {
    //modules configs are held under the module name - dynamically created props
    navMenu: {},
    subNavCount: {}, //obId : 0
    subNavLists: {}, //holds the lists that are queried on sub nav select. Also keeps the filter params for RTU. The list is held against the tid of the sub nav
    selectedModule: null, //the name of the current module
    selectedSubNavId: {} //get the current sub nav details info from [selectedModule]subNavs[selectedSubNavId]
  },
  reducers: {
    setSelectedModuleNameState: (state, action) => {
      const appName = action.payload?.appName ?? action.payload?.data
      state.selectedModule = appName
    },
    setModuleConfigState: (state, action) => {
      const appName = action.payload.appName
      const config = action.payload?.config ?? action.payload?.data

      state[appName] = config
    },
    setSelectedSubNavIdState: (state, action) => {
      //console.log('modules REDUCER setSelectedSubNavIdState', action.payload)
      const subNav = action.payload?.subNav ?? action.payload?.data
      const moduleId = action.payload?.mid ?? action.payload?.moduleId
      if (!moduleId) {
        console.error(`moduleId must be passed into setSelectedSubNavIdState`)
      } else {
        state[moduleId]['activeSubNavId'] = subNav?.tid
      }
    }
  }
})

export const { setModuleConfigState, setSelectedModuleNameState, setSelectedSubNavIdState } = modules.actions

const moduleState = state => state.modules
// Selector to get the name of the selected module
const selectedModuleName = state => state.modules.selectedModule
const subNavList = state => state.modules.subNavLists

// Selector to get the active module's configuration
export const activeModuleConfig = createSelector(
  [moduleState, selectedModuleName],
  (modulesState, selectedModuleName) => (selectedModuleName && modulesState[selectedModuleName]) || {}
)

export const activeSubNavId = createSelector([moduleState, selectedModuleName], (modulesState, selectedModuleName) =>
  selectedModuleName && modulesState[selectedModuleName]
    ? modulesState[selectedModuleName]['activeSubNavId'] || null
    : null
)

export const activeSubnav = createSelector(
  [activeModuleConfig],
  activeModuleConfig =>
    activeModuleConfig.subNav?.find(subNav => subNav.tid === activeModuleConfig.activeSubNavId) ?? {}
)

export const activeSubnavButtons = createSelector(
  [activeSubnav, activeModuleConfig],
  (activeSubnav, activeModuleConfig) => {
    //console.log('activeSubnavButtons activeModuleConfig', activeModuleConfig)
    //console.log('activeSubnavButtons activeSubnav', activeSubnav)
    if (activeSubnav && activeModuleConfig && activeModuleConfig?.actionDefinitions && activeSubnav?.actions) {
      try {
        const matchingActions = activeModuleConfig.actionDefinitions.filter(obj =>
          activeSubnav.actions.includes(obj.tid)
        )
        //console.log('activeSubnavButtons matchingActions', matchingActions)
        return matchingActions ?? []
      } catch (error) {
        console.error(`Error trying to define sub nav actions`, error.message)
        return []
      }
    }
    return []
  }
)

export default modules.reducer

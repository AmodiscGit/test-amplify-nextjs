import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
//import { cacheInstance } from 'src/s48/Core/s48Caching/cache'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

//TODO: Load constants and namespace metadata - from API or cache

const enableLogging = true
const enableVerboseLogging = true

const log = (message, object) => {
  if (enableLogging === true) {
    console.log(`SECURITY STORE: ${message}`, object)
  }
}

const logv = (message, object) => {
  if (enableVerboseLogging === true) {
    console.log(`SECURITY STORE: ${message}`, object)
  }
}

//const metaDataCache = cacheInstance(1000, 'metaDataCache') //approx 12 hours

export const getRoles = createAsyncThunk('appSecurity/getRoles', async params => {
  try {
    let roles = await gqlAPI.gqlAPIListByNameSpaceAndName('S48.SYS.SECURITY.ROLES.ROLE')
    return {
      data: roles
    }
  } catch (error) {
    console.error('appSecurity/getRoles', error.message)
  }
})

export const setUserObject = createAsyncThunk('appSecurity/setUserObject', async userObject => {
  try {
    return {
      data: userObject
    }
  } catch (error) {
    console.error('appSecurity/getUserRoles', error.message)
  }
})

export const saveUserRoles = createAsyncThunk('appSecurity/saveUserRoles', async params => {
  try {
    if (!params.userId) throw new Error('userId cannot be null')
    console.log(`securityStore appSecurity/saveUserRoles params:`, params)
    const savedUser = await gqlAPI.gqlAPISaveUserRoles(params.userId, params.rolesArray, params.stateName)
    console.log('savedUser', savedUser)
    return {
      data: savedUser?.object
    }
  } catch (error) {
    console.error(`There was an error in the securityStore appSecurity/saveUserRoles`, error.message)
  }
})

export const moveRoleToUser = createAsyncThunk('appSecurity/moveRoleToUser', async roleId => {
  return {
    data: roleId
  }
})

export const removeRoleFromUser = createAsyncThunk('appSecurity/removeRoleFromUser', async roleId => {
  return {
    data: roleId
  }
})

export const cancelChanges = createAsyncThunk('appSecurity/cancelChanges', async roleId => {
  return {
    data: null
  }
})

export const appSecurity = createSlice({
  name: 'appSecurity',
  initialState: {
    appIcon: 'eos-icons:loading',
    appTitle: '...',
    allRolesList: [],
    savedUserRolesIds: [],
    allRolesListLessUserRoles: [],
    userVid: null,
    userRoleIds: [],
    userRoles: [],
    userAbilities: [],
    rolesChanged: false,
    // Authenticated user snapshot for non-React consumers (emitters, utils)
    user: null,
    abilitiesArray: []
  },
  reducers: {
    setTitle: (state, action) => {
      state.appTitle = action.payload
    },
    setIcon: (state, action) => {
      state.appIcon = action.payload
    },
    selectSubMetaData: (state, action) => {
      // take tab value and filter child array
      if (state?.selectedMetaData) {
        // TODO: Implement filtering logic
      }
    },
    // New: central place to store the authenticated user for non-React code paths
    setAuthenticatedUser: (state, action) => {
      const { user, abilitiesArray } = action.payload || {}
      state.user = user || null
      state.abilitiesArray = Array.isArray(abilitiesArray) ? abilitiesArray : []
    },
    clearAuthenticatedUser: state => {
      state.user = null
      state.abilitiesArray = []
    }
  },
  extraReducers: builder => {
    builder
      .addCase(getRoles.fulfilled, (state, action) => {
        //log(`getRoles.fulfilled PAYLOAD`, action.payload)
        state.allRolesList = action.payload.data.objects
        state.allRolesListLessUserRoles = action.payload.data.objects
      })
      .addCase(cancelChanges.fulfilled, (state, action) => {
        state.userRoleIds = state.savedUserRolesIds
        const userRoles = state.allRolesList.filter(obj => state.savedUserRolesIds.includes(obj.obId))
        state.userRoles = userRoles
        state.userAbilities = extractAbilities(userRoles)
        state.allRolesListLessUserRoles = state.allRolesList.filter(obj => !state.savedUserRolesIds.includes(obj.obId))
        state.rolesChanged = false
      })
      .addCase(saveUserRoles.fulfilled, (state, action) => {
        console.log(`saveUserRoles.fulfilled`, action.payload.data)
        if (action.payload.data && action.payload.data.roles) {
          state.savedUserRolesIds = action.payload.data.roles
          state.userRoleIds = action.payload.data.roles
          state.allRolesListLessUserRoles = state.allRolesList.filter(
            obj => !action.payload.data.roles.includes(obj.obId)
          )
          const userRoles = state.allRolesList.filter(obj => action.payload.data.roles.includes(obj.obId))
          state.userRoles = userRoles
          state.userAbilities = extractAbilities(userRoles)
        } else {
          state.userRoles = []
          state.userAbilities = []
          state.allRolesListLessUserRoles = state.allRolesList
        }
        state.rolesChanged = false
      })
      .addCase(setUserObject.fulfilled, (state, action) => {
        //log(`setUserObject.fulfilled PAYLOAD`, action.payload)
        if (action.payload.data && action.payload.data.roles) {
          state.userVersion = action.payload.data.vid
          state.savedUserRolesIds = action.payload.data.roles
          state.userRoleIds = action.payload.data.roles
          state.allRolesListLessUserRoles = state.allRolesList.filter(
            obj => !action.payload.data.roles.includes(obj.obId)
          )
          const userRoles = state.allRolesList.filter(obj => action.payload.data.roles.includes(obj.obId))
          state.userRoles = userRoles
          state.userAbilities = extractAbilities(userRoles)
        } else {
          state.userRoles = []
          state.userAbilities = []
          state.allRolesListLessUserRoles = state.allRolesList
        }
        state.rolesChanged = false
      })
      .addCase(moveRoleToUser.fulfilled, (state, action) => {
        //log(`moveRoleToUser.fulfilled PAYLOAD`, action.payload)
        const userRoleIds = state.userRoleIds
        userRoleIds.push(action.payload.data)
        state.userRoleIds.push(action.payload.data)
        state.allRolesListLessUserRoles = state.allRolesList.filter(obj => !userRoleIds.includes(obj.obId))
        const userRoles = state.allRolesList.filter(obj => userRoleIds.includes(obj.obId))
        state.userRoles = userRoles
        state.userAbilities = extractAbilities(userRoles)
        state.rolesChanged = !arraysContainSameValues(userRoleIds, state.savedUserRolesIds)
      })
      .addCase(removeRoleFromUser.fulfilled, (state, action) => {
        let userRoleIds = state.userRoleIds.filter(obId => obId !== action.payload.data)
        state.userRoleIds = userRoleIds
        state.allRolesListLessUserRoles = state.allRolesList.filter(obj => !userRoleIds.includes(obj.obId))
        const userRoles = state.allRolesList.filter(obj => userRoleIds.includes(obj.obId))
        state.userRoles = userRoles
        state.userAbilities = extractAbilities(userRoles)
        state.rolesChanged = !arraysContainSameValues(userRoleIds, state.savedUserRolesIds)
      })
  }
})

export const { setIcon, setTitle, setAuthenticatedUser, clearAuthenticatedUser } = appSecurity.actions

export default appSecurity.reducer

const arraysContainSameValues = (arr1, arr2) => {
  if (arr1.length !== arr2.length) {
    return false
  }

  const sortedArr1 = arr1.slice().sort()
  const sortedArr2 = arr2.slice().sort()

  for (let i = 0; i < sortedArr1.length; i++) {
    if (sortedArr1[i] !== sortedArr2[i]) {
      return false
    }
  }

  return true
}

const extractAbilities = roles => {
  const readAbilities = []
  const createAbilities = []
  const updateAbilities = []
  const deleteAbilities = []
  let manageAll = false
  if (roles.length) {
    roles.forEach(role => {
      role.props.forEach(item => {
        try {
          const valueParts = item.value.split('::')

          const abilityObject = {
            subject: item.key.split(':')[2],
            ...item,
            roleId: role.obId,
            description: valueParts.length > 1 ? valueParts[1] : item.key.split(':')[2]
          }
          if (item.key.startsWith('ABIL:create:')) {
            createAbilities.push(abilityObject)
          } else if (item.key.startsWith('ABIL:read:')) {
            readAbilities.push(abilityObject)
          } else if (item.key.startsWith('ABIL:update:')) {
            updateAbilities.push(abilityObject)
          } else if (item.key.startsWith('ABIL:delete:')) {
            deleteAbilities.push(abilityObject)
          } else if (item.key.startsWith('ABIL:manage:All')) {
            manageAll = true
          }
        } catch (error) {}
      })
    })
  }

  const abilsArrays = {
    readAbilities,
    createAbilities,
    updateAbilities,
    deleteAbilities,
    manageAll
  }

  //console.log(`Abils arrays`, abilsArrays)
  return abilsArrays
}

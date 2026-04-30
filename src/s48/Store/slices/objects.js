import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import { logd } from 'src/s48/Store/utils'
const reducerName = 'objects'

//thunkers that will be implemented in the middleware
export const loadObject = createAsyncThunk(`${reducerName}/loadObject`, async params => {})

export const addObjectsToStore = createAsyncThunk(`${reducerName}/addObjectsToStore`, async params => {})

export const revertObject = createAsyncThunk(`${reducerName}/revertObject`, async params => {})

export const createObject = createAsyncThunk(`${reducerName}/createObject`, async params => {})

export const loadMetaData = createAsyncThunk(`${reducerName}/loadMetaData`, async params => {})

export const createMetaData = createAsyncThunk(`${reducerName}/createMetaData`, async params => {})

export const saveObject = createAsyncThunk(`${reducerName}/saveObject`, async params => {})

export const archiveObject = createAsyncThunk(`${reducerName}/archiveObject`, async params => {})

export const moveObject = createAsyncThunk(`${reducerName}/moveObject`, async params => {})

export const setProperty = createAsyncThunk(`${reducerName}/setProperty`, async params => {})

export const setProperties = createAsyncThunk(`${reducerName}/setProperties`, async params => {})

//LOOKUP LISTS (basically acting as a cache)
export const loadLookupList = createAsyncThunk(`${reducerName}/loadLookupList`, async params => {})

export const invalidateLookupList = createAsyncThunk(`${reducerName}/invalidateLookupList`, async params => {})

// TEMPLATE HANDLING
export const renderObjectTemplate = createAsyncThunk(`${reducerName}/renderObjectTemplate`, async params => {})

export const renderTemplateMock = createAsyncThunk(`${reducerName}/renderTemplateMock`, async params => {})

export const validateObject = createAsyncThunk(`${reducerName}/validateObject`, async params => {})

export const validateObjectForm = createAsyncThunk(`${reducerName}/validateObjectForm`, async params => {})

//UI Feedback
export const setMessage = createAsyncThunk(`${reducerName}/setMessage`, async params => {})

export const objects = createSlice({
  name: 'objects',
  initialState: {
    objectData: {},
    objectState: {},
    originHashes: {},
    objectTemplates: {},
    objectValidationProps: {},
    objectValidations: {},
    lookupLists: {}, //hodes the lookup lists and the filter that created them for update on an emit
    metaData: {},
    processingMessages: {},
    messages: {}
  },
  reducers: {
    setObjectOriginHashState: (state, action) => {
      try {
        //need to hold the original hash
        const { obId, hash } = action.payload
        //console.log('>>>>> setObjectOriginHashState', action.payload)
        state.originHashes[obId] = hash
      } catch (error) {
        console.error(`Error setObjectOriginHashState`, error.message)
      }
    },
    setOriginFormObjectState: (state, action) => {
      //holdes the original persisted object.. for reversion of data
      //and to mark fields as edited
      try {
        const formObject = action.payload?.data ?? action.payload?.formObject
        state.objectState[formObject.obId] = {
          ...state.objectState[formObject.obId],
          originObject: formObject.clone(),
          originVid: formObject.vid
        }
      } catch (error) {
        console.error(`Error setOriginFormObjectState`, error.message)
      }
    },
    setFormObjectState: (state, action) => {
      //to set the 'editable' or 'ephemeral' version
      try {
        const formObject = action?.payload?.data ?? action?.payload?.formObject
        const obId = formObject.obId
        state.objectData[obId] = formObject

        //logd(action, `setFormObjectState`, formObject.hash)

        const originHash = state?.originHashes[obId]
        let edited = false
        if (originHash !== undefined && originHash !== null) {
          edited = originHash !== formObject.hash
        }
        // Do NOT force edited=true for new objects; only mark edited on actual changes vs origin
        state.objectState[obId] = {
          ...state.objectState[obId],
          edited
        }
      } catch (error) {
        console.error(`Error settign object`, error.message)
      }
    },
    addObject: (state, action) => {
      //this is to update all states when a persisted version of the object has changed
      const formObject = action?.payload?.data ?? action?.payload?.formObject ?? action?.payload?.object
      try {
        const obId = formObject.obId
        const hash = formObject.hash
        state.originHashes[obId] = hash
        state.objectState[formObject.obId] = {
          ...state.objectState[obId],
          edited: false,
          originObject: formObject.clone(),
          originVid: formObject.vid
        }
        state.objectData[formObject.obId] = formObject
      } catch (error) {
        console.error(`Error updating object`, error.message)
      }
    },
    updateObject: (state, action) => {
      //this is to update all states when a persisted version of the object has changed
      const formObject = action?.payload?.data ?? action?.payload?.formObject ?? action?.payload?.object
      try {
        const obId = formObject.obId
        const hash = formObject.hash
        state.originHashes[obId] = hash
        state.objectState[formObject.obId] = {
          ...state.objectState[obId],
          edited: false,
          originObject: formObject.clone(),
          originVid: formObject.vid
        }
        state.objectData[formObject.obId] = formObject
      } catch (error) {
        console.error(`Error updating object`, error.message)
      }
    },
    setObjectTemplateState: (state, action) => {
      const template = action?.payload?.data ?? action?.payload?.template
      const obId = action?.payload?.obId
      state.objectTemplates[obId] = template.templateBuild
      state.objectValidationProps[obId] = template.validationProps
    },
    setObjectValidationState: (state, action) => {
      //console.log('!!!!!!!setObjectValidationState', action?.payload)
      const validation = action?.payload?.data ?? action?.payload?.validation
      const obId = action?.payload?.obId
      state.objectValidations[obId] = validation
    },
    setProcesingMessageState: (state, action) => {
      //console.log('>>>>> setProcesingMessageState', action?.payload)
      const message = action?.payload?.data ?? action?.payload?.message
      const obId = action?.payload?.obId
      if (message) {
        state.processingMessages[obId] = message
      } else {
        delete state.processingMessages[obId]
      }
    },
    setLookupList: (state, action) => {
      //lookuplistkey
      //list of objects
      const lookupKey = action?.payload?.key
      const lookupOptions = action?.payload?.data
      state.lookupLists[lookupKey] = lookupOptions
    },
    setMessageState: (state, action) => {
      //console.log('>>>>> setMessage', state, action)
      const message = action?.payload?.data ?? action?.payload?.message
      const obId = action?.payload?.obId
    },
    removeObject: (state, action) => {
      const obId = action?.payload?.data ?? action?.payload?.obId
      if (!obId) {
        console.warn('Objects removeObject did not recieve an obId')
      }
      delete state.objectData[obId]
      delete state.originHashes[obId]
      delete state.objectState[obId]
    },
    resetObjects: state => {
      state.objectData = {}
    }
  }
})

export const {
  setObjectOriginHashState,
  setOriginFormObjectState,
  setFormObjectState,
  //setMetaDataState,
  setObjectTemplateState,
  setObjectValidationState,
  setProcesingMessageState,
  setLookupList,
  setMessageState,
  addObject,
  updateObject,
  removeObject,
  resetObjects
} = objects.actions

const objectsState = state => state.objects
// Selector to get the name of the selected module

export const lookupLists = createSelector([objectsState], objects => objects.lookupLists ?? {})

export default objects.reducer

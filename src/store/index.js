// ** Toolkit imports
import { configureStore } from '@reduxjs/toolkit'
import { persistStore } from 'redux-persist'

// ** Reducers
import modules from 'src/s48/Store/slices/modules'
import global from 'src/s48/Store/slices/global'
import objects from 'src/s48/Store/slices/objects'
import lists from 'src/s48/Store/slices/lists'
import currency from 'src/s48/Store/slices/currency'
import workflow from 'src/s48/Store/slices/workflow'
import metadata from 'src/s48/Store/slices/metaData'
import window from 'src/s48/Store/slices/window'
import windowmanager from 'src/s48/Store/slices/windowmanager'
import thumbs from 'src/s48/Store/slices/thumbs'
import rtu from 'src/s48/Store/slices/rtu'
import analysisResults from 'src/s48/Store/slices/analysisResults'
import caseInfo from 'src/s48/Store/slices/caseInfo'
import pendingObjects from 'src/s48/Store/slices/pendingObjects'
import uploadProgress from 'src/s48/Store/slices/uploadProgress'

import fileStore from 'src/s48/FileStorage/store/fileStore'
import securityStore from 'src/s48/Store/slices/securityStore'

//MIDDLEWARE
import { modulesMid } from 'src/s48/Store/middleware/modulesMid'
import { windowsMid } from 'src/s48/Store/middleware/windowsMid'
import { objectsMid } from 'src/s48/Store/middleware/objectsMid'
import { rtuMid } from 'src/s48/Store/middleware/rtuMid'
import { workflowMid } from 'src/s48/Store/middleware/workflowMid'
import { dynamicActionsMid } from 'src/s48/Store/middleware/dynamicActionsMid'

// Redux Persist
import { persistReducer } from 'redux-persist'
import storage from 'redux-persist/lib/storage'

// Persist Configuration for Global Reducer
const globalPersistConfig = {
  key: 'global',
  storage,
  whitelist: ['appIcon', 'appTitle', 'appNav', 'windows', 'windowsZIndex', 'devMode', 'focusedWindowId']
}

const windowManagerPersistConfig = {
  key: 'windowmanager',
  storage,
  blacklist: ['allWindows', 'windowMap', 'zIndex', 'windows', 'windows_data'] // Exclude all window data structures
}

// Persisted Reducers
const persistedGlobalReducer = persistReducer(globalPersistConfig, global)
const persistedWindowsManagerReducer = persistReducer(windowManagerPersistConfig, windowmanager)

export const store = configureStore({
  reducer: {
    modules,
    global: persistedGlobalReducer,
    window,
    windowmanager: persistedWindowsManagerReducer,
    thumbs,
    metadata,
    objects,
    lists,
    currency,
    workflow,
    rtu,
    fileStore,
    securityStore,
    analysisResults,
    caseInfo,
    pendingObjects,
    uploadProgress
  },
  middleware: getDefaultMiddleware => [
    ...getDefaultMiddleware({
      serializableCheck: false
    }),
    // RESTART AFTER EDIT
    modulesMid,
    windowsMid,
    workflowMid,
    rtuMid,
    objectsMid,
    dynamicActionsMid
  ]
})

export const persistor = persistStore(store)

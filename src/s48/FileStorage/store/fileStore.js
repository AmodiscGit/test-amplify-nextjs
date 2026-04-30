import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import FileStoreUploadProcessor from './fileStoreProcessor'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
// import { gqlAPIAddFileToObject } from 'src/s48/Core/s48GQL/gqlAPI'
// import AnalyticsDashboard from 'src/pages/dashboards/analytics'

const storeName = 'fileStore'
const enableLogging = true
const enableVerboseLogging = true

const log = (message, object) => {
  if (enableLogging === true) {
    console.log(`STORE FILES: ${message}`, object)
  }
}

const logv = (message, object) => {
  if (enableVerboseLogging === true) {
    console.log(`STORE FILES (verbose): ${message}`, object)
  }
}

export const initiateUploadProcessor = createAsyncThunk(
  `${storeName}/initiateUploadProcessor`,
  async (params, { dispatch, getState }) => {
    try {
      //log(`${storeName}/initiateUploadProcessor new FileStoreUploadProcessor`, params)
      const { object, propMetaData } = params
      if (!object || !propMetaData || propMetaData.key === '') {
        throw new Error(
          'STORE: initiateUploadProcessor some input params are invalid. (const { object, propMetaData } = params)'
        )
      }
      params[`dispatch`] = dispatch
      const state = getState()
      const fileStore = state.fileStore
      const processorId = `${object.obId}|${propMetaData.key.toUpperCase()}`
      //log(`${storeName}/initiateUploadProcessor processorId`, processorId)
      let processor = fileStore.uploadProcessors[processorId]

      if (!processor) {
        //get complete files...
        //log(`${storeName}/initiateUploadProcessor initiateUploadProcessor create`, processorId)
        processor = new FileStoreUploadProcessor(params)
      } else {
        processor.processingList = params.files
      }
      processor.startUpload()
      //log(`${storeName}/initiateUploadProcessor new FileStoreUploadProcessor`, processor)

      return {
        processorId: processorId,
        processor: processor
      }
    } catch (error) {
      console.error(`${storeName}/initiateUploadProcessor`, error.message)
    }
  }
)

export const updateProcessor = createAsyncThunk(`${storeName}/updateProcessor`, async params => {
  try {
    return { processor: params.processor }
  } catch (error) {
    console.error(`${storeName}/updateProcessor`, error.message)
  }
})

export const clearProcessor = createAsyncThunk(`${storeName}/clearProcessors`, async params => {
  try {
    return { processorId: params.processorId }
  } catch (error) {
    console.error(`${storeName}/clearProcessor`, error.message)
  }
})

export const clearAllProcessors = createAsyncThunk(`${storeName}/clearAllProcessors`, async (params, { dispatch }) => {
  return { data: null }
})

export const addToFileUploadCount = createAsyncThunk(`${storeName}/addToFileUploadCount`, async params => {
  try {
    console.log(`fileStore ${storeName}/addToFileUploadCount`, params)
    return {
      obId: params.obId,
      count: params.count
    }
  } catch (error) {
    console.error(`${storeName}/addToFileUploadCount`, error.message)
  }
})

export const fileComplete = createAsyncThunk(`${storeName}/fileComplete`, async (params, { dispatch }) => {
  //save to database...

  dispatch(setCompleteWaiting({ fileListKey: params.listKey, status: true }))
  const result = await gqlAPI.gqlAPIAddFileToObject(params.fileInfo)
  //log(`${storeName}/fileComplete result`, result)
  return {
    listKey: params.listKey,
    obId: params.obId,
    data: result
  }
})

const setCompleteWaiting = createAsyncThunk(`${storeName}/setCompleteWaiting`, async props => {
  //log(`${storeName}/setCompleteWaiting props`, props)
  return {
    fileListKey: props.fileListKey,
    status: props.status
  }
})

export const listFiles = createAsyncThunk(`${storeName}/listFiles`, async params => {
  const startTime = Date.now();
  try {
    console.log(`⏱️ [listFiles] Starting GraphQL query for ${params.obId}/${params.fileGroup}`);
    
    const fileListResult = await gqlAPI.gqlAPIListFiles(params.obId, params.fileGroup)
    
    const elapsed = Date.now() - startTime;
    console.log(`⏱️ [listFiles] GraphQL query completed in ${elapsed}ms, got ${fileListResult?.files?.length || 0} files`);
    
    //log(`${storeName}/listFiles fileList`, fileListResult)
    return {
      data: fileListResult.files,
      obId: params.obId,
      fileGroup: params.fileGroup
    }
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`⏱️ [listFiles] GraphQL query FAILED after ${elapsed}ms:`, error.message)
  }
})

export const setProcessingFileList = createAsyncThunk(`${storeName}/setProcessingFileList`, async params => {
  try {
    //log(`${storeName}/setProcessingFileList`, params)
    return {
      data: params.fileList,
      obId: params.obId,
      fileGroup: params.fileGroup
    }
  } catch (error) {
    console.error(`${storeName}/listFiles`, error.message)
  }
})

export const deleteFile = createAsyncThunk(`${storeName}/deleteFile`, async params => {
  //fileProcessorId
  //fileKey
  try {
    if (!params?.fileKey) throw new Error('params.fileKey cannot be null')
    if (!params?.fileProcessorId) throw new Error('params.fileProcessorId cannot be null')
    const result = await gqlAPI.gqlAPIDeleteFileFromObject(params.fileKey)
    log(`${storeName}/deleteFile. result:`, result)
    if (result?.statusCode === 200) {
      //remove from the store list...
      return {
        fileKey: params.fileKey,
        fileProcessorId: params.fileProcessorId,
        message: 'File deleted'
      }
    } else {
      return {
        fileKey: null,
        message: result.message
      }
    }
  } catch (error) {
    console.error(`${storeName}/deleteFile`, error.message)
  }
})

export const fileStoreSlicer = createSlice({
  name: 'fileStore',
  initialState: {
    uploadProcessors: {},
    processorUpdateStamp: '',
    processingFileList: {},
    fileLists: {},
    fileStatus: {},
    runningProcessors: 0,
    uploadingFileCount: {}
  },
  reducers: {
    resetFileStore: (state) => {
      // Reset entire fileStore to initial state to reduce payload before navigation
      state.uploadProcessors = {}
      state.processorUpdateStamp = ''
      state.processingFileList = {}
      state.fileLists = {}
      state.fileStatus = {}
      state.runningProcessors = 0
      state.uploadingFileCount = {}
    }
  },
  extraReducers: builder => {
    builder
      .addCase(setCompleteWaiting.fulfilled, (state, action) => {
        //log(`setCompleteWaiting.fulfilled, PAYLOAD`, action.payload)
        try {
          state.fileStatus[action.payload.fileListKey] = {}
          state.fileStatus[action.payload.fileListKey]['completeWaiting'] = action.payload.status
        } catch (error) {} //SWALLOW
      })
      .addCase(listFiles.fulfilled, (state, action) => {
        //log(`listFiles.fulfilled, PAYLOAD`, action.payload)
        const fileListKey = `${action.payload.obId}|${action.payload.fileGroup.toUpperCase()}`
        state.fileLists[fileListKey] = action.payload.data
      })
      .addCase(deleteFile.fulfilled, (state, action) => {
        log(`deleteFile.fulfilled, PAYLOAD`, action.payload)

        try {
          const { fileKey, fileProcessorId } = action.payload || {}
          if (!fileKey || !fileProcessorId) return

          const existingList = state.fileLists[fileProcessorId]
          if (!Array.isArray(existingList)) {
            console.error(`The file list ${fileProcessorId} does not exist`)
            return
          }

          // Remove any entries that match the base filename (strip the timestamp prefix)
          const regex = /\/\d+-(.+)$/
          const match = fileKey.match(regex)
          const fileName = match ? match[1] : ''

          const filtered = fileName
            ? existingList.filter(item => item?.fileKey?.indexOf(fileName) === -1)
            : existingList.filter(item => item?.fileKey !== fileKey)

          state.fileLists[fileProcessorId] = filtered
        } catch (err) {
          console.error('Error updating file list after delete:', err?.message)
        }
      })
      .addCase(initiateUploadProcessor.fulfilled, (state, action) => {
        //log(`initiateUploadProcessor starting upload processorId`, action.payload.processorId)
        //action.payload.processor.startUpload()
        state.uploadProcessors[action.payload.processorId] = action.payload.processor
        state.runningProcessors = state.runningProcessors + 1
        state.processorUpdateStamp = new Date().toISOString()
      })
      .addCase(updateProcessor.fulfilled, (state, action) => {
        const processor = action.payload.processor
        //log(`updateProcessor.fulfilled`, action.payload)
        state.processorUpdateStamp = new Date().toISOString()
        state.uploadProcessors[processor.id] = processor
      })
      .addCase(clearAllProcessors.fulfilled, (state, action) => {
        state.uploadProcessors = {}
        state.runningProcessors = 0
      })
      .addCase(clearProcessor.fulfilled, (state, action) => {
        delete state.uploadProcessors[action.payload.processorId]
        state.runningProcessors = state.runningProcessors - 1
      })
      .addCase(addToFileUploadCount.fulfilled, (state, action) => {
        log('addToFileUploadCount action.payload.obId', action.payload.obId)
        state.uploadingFileCount[action.payload.obId] = action.payload.count
        //let currentCount = state.uploadingFileCount[action.payload.obId]
        // if (!currentCount) { currentCount = 0 }
        // log('addToFileUploadCount currentCount:', currentCount)
        // state.uploadingFileCount[action.payload.obId] = currentCount + 1
      })
      .addCase(fileComplete.fulfilled, (state, action) => {
        log('fileComplete PAYLOAD', action.payload)
        const fileListKey = action.payload.listKey
        const fileLists = state.fileLists
        //log('fileComplete fileLists', fileLists)
        
        // Ensure the fileLists entry exists before pushing
        if (!state.fileLists[fileListKey]) {
          state.fileLists[fileListKey] = []
        }
        
        state.fileLists[fileListKey].push(action.payload.data.fileInfo)
        state.fileStatus[fileListKey]['completeWaiting'] = false
        log(`state.fileLists[fileListKey]`, state.fileLists[fileListKey])
        log('fileComplete action.payload.obId', action.payload.obId)
        // let currentCount = state.uploadingFileCount[action.payload.obId]
        // log('complete currentCount:', currentCount)
        // if (currentCount > 0) {
        //   state.uploadingFileCount[action.payload.obId] = currentCount - 1
        // }
      })
  }
})

export const { resetFileStore } = fileStoreSlicer.actions

export default fileStoreSlicer.reducer

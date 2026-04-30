import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  isUploading: false,
  currentFile: null,
  currentFileIndex: 0,
  totalFiles: 0,
  bytesUploaded: 0,
  totalBytes: 0,
  percentComplete: 0,
  message: '',
}

const uploadProgressSlice = createSlice({
  name: 'uploadProgress',
  initialState,
  reducers: {
    startUpload: (state, action) => {
      state.isUploading = true
      state.currentFile = action.payload.fileName || 'Unknown'
      state.currentFileIndex = action.payload.fileIndex || 0
      state.totalFiles = action.payload.totalFiles || 0
      state.bytesUploaded = 0
      state.totalBytes = action.payload.fileSize || 0
      state.percentComplete = 0
      state.message = action.payload.message || 'Uploading...'
    },

    updateUploadProgress: (state, action) => {
      state.bytesUploaded = action.payload.bytesUploaded || 0
      state.totalBytes = action.payload.totalBytes || state.totalBytes
      state.percentComplete = state.totalBytes > 0 ? Math.round((state.bytesUploaded / state.totalBytes) * 100) : 0
      state.message = action.payload.message || `Uploading: ${state.percentComplete}%`
    },

    completeFileUpload: (state, action) => {
      const oldIndex = state.currentFileIndex
      state.currentFileIndex = (state.currentFileIndex || 0) + 1
      state.message = action.payload.message || `File ${state.currentFileIndex}/${state.totalFiles} complete`
      console.log(`  📈 [REDUCER] completeFileUpload: file ${oldIndex} → ${state.currentFileIndex}, message: "${state.message}"`)
    },

    endUpload: (state) => {
      state.isUploading = false
      state.currentFile = null
      state.bytesUploaded = 0
      state.percentComplete = 0
      state.message = 'Upload complete'
    },

    resetUploadProgress: (state) => {
      return initialState
    },
  },
})

export const {
  startUpload,
  updateUploadProgress,
  completeFileUpload,
  endUpload,
  resetUploadProgress,
} = uploadProgressSlice.actions

export default uploadProgressSlice.reducer

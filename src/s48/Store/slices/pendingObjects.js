import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  audioObjects: [],      // Array of pending audio objects with transcript data
  videoSteps: [],        // Array of pending video steps
  tempCaseId: null,      // Temporary UUID for organizing all pending objects
}

const pendingObjectsSlice = createSlice({
  name: 'pendingObjects',
  initialState,
  reducers: {
    /**
     * Add a pending audio object to the store
     * @param {Object} action.payload - { fileName, transcript, transcriptId, caseName, createdAt }
     */
    addPendingAudioObject: (state, action) => {
      state.audioObjects.push({
        id: action.payload.id,
        fileName: action.payload.fileName,
        transcript: action.payload.transcript,
        transcriptId: action.payload.transcriptId,
        caseName: action.payload.caseName,
        createdAt: action.payload.createdAt,
        s3Key: action.payload.s3Key, // Path to uploaded file in S3
      })
    },

    /**
     * Add a pending video step to the store
     * @param {Object} action.payload - { id, title, stepNumber, files, caseName, createdAt, contentLevel }
     */
    addPendingVideoStep: (state, action) => {
      state.videoSteps.push({
        id: action.payload.id,
        title: action.payload.title,
        stepNumber: action.payload.stepNumber,
        files: action.payload.files, // Array of file metadata
        caseName: action.payload.caseName,
        createdAt: action.payload.createdAt,
        contentLevel: action.payload.contentLevel, // Content classification level (1, 2, or 3)
        s3Keys: action.payload.s3Keys, // Paths to uploaded files in S3
      })
    },

    /**
     * Remove a pending audio object by ID
     */
    removePendingAudioObject: (state, action) => {
      state.audioObjects = state.audioObjects.filter(
        obj => obj.id !== action.payload
      )
    },

    /**
     * Remove a pending video step by ID
     */
    removePendingVideoStep: (state, action) => {
      state.videoSteps = state.videoSteps.filter(
        step => step.id !== action.payload
      )
    },

    /**
     * Set the temporary case ID for organizing all pending objects
     */
    setTempCaseId: (state, action) => {
      state.tempCaseId = action.payload
    },

    /**
     * Clear all pending objects (called after successful Gemini analysis and batch save)
     */
    clearPendingObjects: (state) => {
      return initialState
    },

    /**
     * Update a pending audio object
     */
    updatePendingAudioObject: (state, action) => {
      const index = state.audioObjects.findIndex(obj => obj.id === action.payload.id)
      if (index !== -1) {
        state.audioObjects[index] = { ...state.audioObjects[index], ...action.payload.updates }
      }
    },

    /**
     * Update a pending video step
     */
    updatePendingVideoStep: (state, action) => {
      const index = state.videoSteps.findIndex(step => step.id === action.payload.id)
      if (index !== -1) {
        state.videoSteps[index] = { ...state.videoSteps[index], ...action.payload.updates }
      }
    },
  },
})

export const {
  addPendingAudioObject,
  addPendingVideoStep,
  removePendingAudioObject,
  removePendingVideoStep,
  setTempCaseId,
  clearPendingObjects,
  updatePendingAudioObject,
  updatePendingVideoStep,
} = pendingObjectsSlice.actions

export default pendingObjectsSlice.reducer

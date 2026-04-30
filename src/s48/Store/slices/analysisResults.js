import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  analysisData: null,
  procSummarySectionData: null,
  deepDiveSectionData: null,
  quickfireSectionData: null,
  mcqSectionData: null,
  sourceAudioFile: null, // Store original audio/video file from PromptMaker
  sourceFileName: null,
  sourceAudioFiles: null, // Store multiple audio/video files from bulk analysis
  sourceFileNames: null, // Store file names for bulk analysis
  isBulkAnalysis: false, // Flag to indicate bulk analysis
  loading: false,
  error: null,
}

const analysisResultsSlice = createSlice({
  name: 'analysisResults',
  initialState,
  reducers: {
    setAnalysisData: (state, action) => {
      state.analysisData = action.payload
      
      // Extract and store source file if present (single video)
      if (action.payload?.sourceAudioFile) {
        state.sourceAudioFile = action.payload.sourceAudioFile
        state.sourceFileName = action.payload.sourceFileName
      }
      
      // Extract and store source files if present (bulk analysis)
      if (action.payload?.sourceAudioFiles) {
        state.sourceAudioFiles = action.payload.sourceAudioFiles
        state.sourceFileNames = action.payload.sourceFileNames
        state.isBulkAnalysis = action.payload.isBulkAnalysis || false
      }
      
      // Handle both new and old format
      const data = action.payload
      
      // NEW FORMAT: Direct properties (procedureSummary, deepDive, mcqStructure, quickfireStructure)
      if (data.procedureSummary || data.deepDive || data.mcqStructure || data.quickfireStructure) {
        // Procedure Summary
        state.procSummarySectionData = data.procedureSummary ? 
          { title: 'Summary', details: data.procedureSummary } : null
        
        // Deep Dive
        state.deepDiveSectionData = data.deepDive || []
        
        // MCQ
        state.mcqSectionData = data.mcqStructure ? 
          { title: 'Multiple Choice Questions', mcq: data.mcqStructure } : null
        
        // Quickfire
        state.quickfireSectionData = data.quickfireStructure ? 
          { title: 'Quickfire Flashcards', flashcards: data.quickfireStructure } : null
      }
      // OLD FORMAT: sections array (for backward compatibility)
      else if (data.sections) {
        const sections = data.sections
        
        // Extract Procedure Summary (output 10 - "Summary" section)
        state.procSummarySectionData = sections.find(s => s.title === 'Summary')
        
        // Extract Deep Dive (outputs 1-9)
        state.deepDiveSectionData = sections.filter(s => 
          ['AI Overview', 'Surgical Steps', 'Anatomical Landmarks', 'Instruments & Equipment', 
           'Measurements & Technical Details', 'Key Teaching Points', 'Complication Risks & Precautions',
           'Time Estimates', 'Q&A', 'Tips & Tricks'].includes(s.title)
        )
        
        // Extract Quickfire (output 12 - "Quickfire Flashcards" section)
        state.quickfireSectionData = sections.find(s => s.title === 'Quickfire Flashcards')
        
        // Extract MCQ (output 11 - "Multiple Choice Questions" section)
        state.mcqSectionData = sections.find(s => s.title === 'Multiple Choice Questions')
      }
    },
    clearAnalysisData: (state) => {
      state.analysisData = null
      state.procSummarySectionData = null
      state.deepDiveSectionData = null
      state.quickfireSectionData = null
      state.mcqSectionData = null
      state.sourceAudioFile = null
      state.sourceFileName = null
      state.sourceAudioFiles = null
      state.sourceFileNames = null
      state.isBulkAnalysis = false
      state.error = null
    },
    setAnalysisLoading: (state, action) => {
      state.loading = action.payload
    },
    setAnalysisError: (state, action) => {
      state.error = action.payload
    },
  }
})

export const { setAnalysisData, clearAnalysisData, setAnalysisLoading, setAnalysisError } = analysisResultsSlice.actions
export default analysisResultsSlice.reducer

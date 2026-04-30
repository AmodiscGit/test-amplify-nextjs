import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  case: '',
  surgeon: '',
  hospital: '',
  procedureDate: '',
  participant: '',
  creator: null, // userId of the person who created the case (creatorSub)
  tempCaseId: null, // Temporary UUID for organizing objects during draft phase
  caseObjectId: null, // S48 backend object ID (only set after Gemini succeeds)
  saveStatus: 'draft', // 'draft' | 'saving' | 'saved' | 'failed'
  analysisId: null, // obId of the AI outputs object
};

const caseInfoSlice = createSlice({
  name: 'caseInfo',
  initialState,
  reducers: {
    setCaseInfo: (state, action) => {
      return action.payload;
    },
    updateCaseField: (state, action) => {
      const { field, value } = action.payload;
      state[field] = value;
    },
    setCaseObjectId: (state, action) => {
      state.caseObjectId = action.payload;
    },
    setTempCaseId: (state, action) => {
      state.tempCaseId = action.payload;
    },
    setSaveStatus: (state, action) => {
      state.saveStatus = action.payload;
    },
    setAnalysisId: (state, action) => {
      state.analysisId = action.payload;
    },
    clearCaseInfo: (state) => {
      return initialState;
    },
  },
});

export const { 
  setCaseInfo, 
  updateCaseField, 
  setCaseObjectId, 
  setTempCaseId,
  setSaveStatus,
  setAnalysisId,
  clearCaseInfo 
} = caseInfoSlice.actions;
export default caseInfoSlice.reducer;

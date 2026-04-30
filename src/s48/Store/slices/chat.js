import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

const reducerName = 'chat'

export const someThunker = createAsyncThunk(`${reducerName}/someThunker`, async params => {})

export const chat = createSlice({
  name: reducerName,
  initialState: {
    ticketData: {}
  },
  reducers: {
    setSomeState: (state, action) => {}
  }
})

export const { setSomeState } = chat.actions

export default chat.reducer

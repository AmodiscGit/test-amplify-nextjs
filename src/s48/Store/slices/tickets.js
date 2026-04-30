import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

const reducerName = 'tickets'

export const someThunker = createAsyncThunk(`${reducerName}/someThunker`, async params => {})

export const tickets = createSlice({
  name: reducerName,
  initialState: {
    ticketData: {}
  },
  reducers: {
    setSomeState: (state, action) => {}
  }
})

export const { setSomeState } = tickets.actions

export default tickets.reducer

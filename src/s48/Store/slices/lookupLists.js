import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

const reducerName = 'lookuplists'

export const someThunker = createAsyncThunk(`${reducerName}/someThunker`, async params => {})

export const lookuplists = createSlice({
  name: reducerName,
  initialState: {
    ticketData: {}
  },
  reducers: {
    setSomeState: (state, action) => {}
  }
})

export const { setSomeState } = lookuplists.actions

export default lookuplists.reducer

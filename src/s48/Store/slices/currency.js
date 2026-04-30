import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import chalk from 'chalk'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { CurrencyExchangeClass } from './supportClasses/CurrencyClass'
const reducerName = 'currency'

const enableLogging = true
const enableDebugLogging = true

const log = (message, object) => {
  if (enableLogging === true) {
    console.log(`CURRENCY STORE: ${message}`, object)
  }
}

const logd = (message, object) => {
  if (enableDebugLogging === true) {
    console.log(chalk.black.bgCyanBright(`CURRENCY STORE DEBUG: ${message}`), object)
  }
}

const loge = (message, object) => {
  console.error(`CURRENCY STORE ERROR: ${message}`, object)
}

export const loadCurrencyInstance = createAsyncThunk('currency/loadCurrencyInstance', async params => {
  try {
    const currencyQuery = await gqlAPI.gqlAPIListByNameSpaceAndName('CENTRUS.CURRENCY')
    //log(`>>>>>>> loadCurrencyInstance currencyQuery`, currencyQuery)
    const currencyClassInstance = new CurrencyExchangeClass(currencyQuery.objects)
    //log(`loadCurrencyInstance currencyClassInstance`, currencyClassInstance)
    return {
      data: currencyClassInstance
    }
  } catch (error) {
    console.error(`CURRENCY STORE ERROR: currency/loadCurrencyInstance`, error.message)
  }
})

// Create the appGlobal slice
export const currency = createSlice({
  name: 'currency',
  initialState: {
    currencyInstance: null
  },
  reducers: {
    clearCurrencyInstance: (state, action) => {
      state.currencyInstance = null
    }
  },
  extraReducers: builder => {
    builder.addCase(loadCurrencyInstance.fulfilled, (state, action) => {
      if (action.payload?.data) {
        state.currencyInstance = action.payload.data
      }
    })
  }
})

export const { setIcon } = currency.actions

const currencyState = state => state.currency

// export const devModeSelector = createSelector([currencyState], currencyState => currency.currencyInstance ?? false)

export default currency.reducer

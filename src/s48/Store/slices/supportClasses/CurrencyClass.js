import chalk from 'chalk'
const enableLog = false
import { generateUniqueId } from 'src/s48/Core/s48Utilities/dataUtils'
import {
  normaliseToUTC,
  parseDate,
  formatDate,
  isWorkingDay,
  getNextWorkday,
  getPreviousWorkday,
  calculateWorkingDays,
  getDayOfWeek
} from 'src/s48/Utilities/timeUtils'

export class CurrencyExchangeClass {
  constructor(data) {
    this.exchangeData = convertData(data)
  }

  generateExchangeSchedule({ item }) {
    logInfo(`generateExchangeSchedule for`, item)

    const {
      schedId,
      name = 'Exchange schedule',
      from,
      to,
      currency,
      currencyPrice,
      units = 1,
      payload = 24.5,
      loadsPerDay,
      tonnesPerDay,
      weekLength,
      finType,
      type = 'tonne',
      notes
    } = item

    const currencyEntry = this.exchangeData[currency]
    if (!currencyEntry) {
      throw new Error(`Currency ${currency} not found`)
    }

    let entryRangeFrom = normaliseToUTC(parseDate(from))
    const entryRangeTo = normaliseToUTC(parseDate(to))
    const result = []

    const exchangeSchedule = currencyEntry.sched

    let sumGBP = 0
    let sumLoads = 0
    let sumTonnes = 0

    for (let i = 0; i < exchangeSchedule.length; i++) {
      try {
        const exchangeEntry = exchangeSchedule[i]
        const exchangeEntryFromDate = normaliseToUTC(parseDate(exchangeEntry.from))

        const exchangeEntryToDate =
          i + 1 < exchangeSchedule.length
            ? normaliseToUTC(parseDate(exchangeSchedule[i + 1].from))
            : new Date(
                exchangeEntryFromDate.getFullYear() + 10,
                exchangeEntryFromDate.getMonth(),
                exchangeEntryFromDate.getDate()
              )

        const initialEffectiveFrom = exchangeEntryFromDate >= entryRangeFrom ? exchangeEntryFromDate : entryRangeFrom
        const initialEffectiveTo = exchangeEntryToDate <= entryRangeTo ? exchangeEntryToDate : entryRangeTo

        if (initialEffectiveFrom > entryRangeTo || initialEffectiveTo < entryRangeFrom) {
          logInfo('Skipping out-of-range entry', exchangeEntry)
          continue
        }

        const adjustedFrom = isWorkingDay(initialEffectiveFrom, weekLength)
          ? initialEffectiveFrom
          : getNextWorkday(initialEffectiveFrom, weekLength)

        const adjustedTo = isWorkingDay(initialEffectiveTo, weekLength)
          ? initialEffectiveTo
          : getPreviousWorkday(initialEffectiveTo, weekLength)

        if (adjustedFrom > adjustedTo) continue

        const rate = exchangeEntry.exchangeRate

        let tonnePriceExchanged = 0
        let loadPriceExchanged = 0

        if (type === 'tonne') {
          logInfo('Calculating price per tonne', exchangeEntry)
          tonnePriceExchanged = currencyPrice / rate
          loadPriceExchanged = tonnePriceExchanged * payload
        } else {
          logInfo('Calculating price per load', exchangeEntry)
          loadPriceExchanged = currencyPrice / rate
          tonnePriceExchanged = loadPriceExchanged / payload
        }

        const tonnePriceExchangedRounded = tonnePriceExchanged.toFixed(2)
        const loadPriceExchangedRounded = loadPriceExchanged.toFixed(2)
        const workingDays = calculateWorkingDays(adjustedFrom, adjustedTo, weekLength)
        const totalLoads = workingDays * loadsPerDay
        const totalTonnes = totalLoads * payload
        sumTonnes = sumTonnes + totalTonnes

        sumLoads = sumLoads + totalLoads
        const totalCurrencyPrice = totalTonnes * currencyPrice
        const totalGBPPrice = totalTonnes * tonnePriceExchanged
        const totalGBPPricePerLoad = tonnePriceExchanged * payload

        sumGBP = sumGBP + totalGBPPrice

        const itemResult = {
          ...item,
          id: generateUniqueId(),
          schedId,
          dateFrom: formatDate(adjustedFrom),
          dateTo: formatDate(adjustedTo),
          dateFromDay: getDayOfWeek(adjustedFrom),
          dateToDay: getDayOfWeek(adjustedTo),
          currencyDateFrom: formatDate(exchangeEntryFromDate),
          // currency,
          // currencyPrice,
          currencyExchRate: rate,
          tonnePriceExchanged: tonnePriceExchanged,
          tonnePriceExchangedRounded: tonnePriceExchangedRounded,
          loadPriceExchanged,
          loadPriceExchangedRounded,
          loadsPerWeek: units,
          totalLoads, //
          totalTonnes, //
          totalCurrencyPrice, //
          totalGBPPrice, //
          totalGBPPricePerLoad,

          workingDays,
          tonnesPerDay,
          payload
        }

        logInfo('Calculating item result', itemResult)

        result.push(itemResult)

        // Ensure the next period starts from the next working day after adjustedTo
        entryRangeFrom = getNextWorkday(adjustedTo, weekLength)
      } catch (error) {
        logError(`Error processing exchange entry at index ${i}`, { message: error.message })
      }
    }

    //const gbpTotal = result.reduce((sum, item) => sum + item.totalGBPPrice, 0)
    //const totalLoads = result.reduce((sum, item) => sum + item.totalLoads, 0)

    //const totalTonnes = totalLoads * payload

    const returnResult = { schedule: result, sumGPP: sumGBP, sumLoads, sumTonnes }
    logInfo(`returnResult`, returnResult)
    return returnResult
  }
}

const convertData = data => {
  const convertedData = {}
  data.forEach(obj => {
    let currSched = []
    if (obj?.currencyschedule) {
      try {
        currSched = JSON.parse(obj?.currencyschedule)
      } catch (error) {}
    }
    convertedData[obj.objName] = { obId: obj.obId, sched: currSched }
  })
  return convertedData
}

const logInfo = (message, object) => {
  if (enableLog) {
    console.log(chalk.white.bgYellow(`CurrencyExchangeClass: . ${message}`), object ?? 'No object')
  }
}

const logError = (message, object) => {
  console.log(chalk.red.bgYellow(`ERROR: CurrencyExchangeClass: . ${message}`), object ?? 'No object')
}

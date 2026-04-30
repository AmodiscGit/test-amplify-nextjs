/**
 * Formats a date string based on a template.
 *
 * @param {string} isoDate - The date string in ISO format.
 * @param {string} template - The template for formatting.
 * - MM: Month as two digits
 * - mm: Month as short name
 * - DD: Day as two digits
 * - dd: Day as short name
 * - YY: Year as last two digits
 * - YYYY: Full Year
 * - HH: UTC Hours as two digits
 * - hh: Local Hours as two digits
 * - MI: UTC Minutes as two digits
 * - mi: Local Minutes as two digits
 *
 * @returns {string} The formatted date string.
 */
export const formatDateTemplate = (isoDate, template) => {
  const date = new Date(isoDate)

  const replacements = {
    MM: (date.getUTCMonth() + 1).toString().padStart(2, '0'),
    mm: date.toLocaleString('default', { month: 'short' }),
    DD: date.getUTCDate().toString().padStart(2, '0'),
    dd: date.toLocaleString('default', { weekday: 'short' }),
    YY: date.getUTCFullYear().toString().slice(2),
    YYYY: date.getUTCFullYear(),
    HH: date.getUTCHours().toString().padStart(2, '0'),
    hh: date.getHours().toString().padStart(2, '0'),
    MI: date.getUTCMinutes().toString().padStart(2, '0'),
    mi: date.getMinutes().toString().padStart(2, '0')
  }

  const formattedDate = template.replace(/MM|mm|DD|dd|YY|YYYY|HH|hh|MI|mi/g, match => replacements[match] || match)

  return formattedDate
}

export const formatISODateShort = isoDate => {
  try {
    const date = new Date(isoDate)
    const year = date.getFullYear()
    const month = date.toLocaleString('default', { month: 'long' })
    const day = date.getDate()
    return `${day}, ${month}  ${year}`
  } catch (error) {
    return 'not a date'
  }
}

export const formatISODateLong = isoDate => {
  const date = new Date(isoDate)
  const year = date.getFullYear()
  const month = date.toLocaleString('default', { month: 'long' })
  const day = date.getDate()
  const hours = date.getHours()
  const minutes = date.getMinutes()
  return `${day}, ${month} ${year} ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
}

export const calculateSLAEnd = (
  startTime,
  slaHrs,
  holidays = [],
  returnLocalTime = false,
  includeSaturday = false,
  includeSunday = false
) => {
  try {
    let endTime = new Date(startTime)
    const workingHoursPerDay = 24
    let slaDays = Math.floor(slaHrs / workingHoursPerDay)
    let remainingHours = slaHrs % workingHoursPerDay

    // Adding whole days first
    while (slaDays > 0) {
      endTime.setDate(endTime.getDate() + 1)
      if (!includeSaturday && endTime.getDay() === 6) continue
      if (!includeSunday && endTime.getDay() === 0) continue

      const isHoliday = holidays.some(holiday => {
        const holidayDate = new Date(holiday)
        return (
          holidayDate.getDate() === endTime.getDate() &&
          holidayDate.getMonth() === endTime.getMonth() &&
          holidayDate.getFullYear() === endTime.getFullYear()
        )
      })
      if (isHoliday) continue

      slaDays--
    }

    // Now adding the remaining hours
    endTime = new Date(endTime.getTime() + remainingHours * 60 * 60 * 1000)

    // Checking if we landed on a weekend or holiday, and if so, push to next working day
    while (true) {
      if (!includeSaturday && endTime.getDay() === 6) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }
      if (!includeSunday && endTime.getDay() === 0) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }

      const isHoliday = holidays.some(holiday => {
        const holidayDate = new Date(holiday)
        return (
          holidayDate.getDate() === endTime.getDate() &&
          holidayDate.getMonth() === endTime.getMonth() &&
          holidayDate.getFullYear() === endTime.getFullYear()
        )
      })
      if (isHoliday) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }

      break
    }

    const returndate = returnLocalTime ? endTime.toString() : endTime.toISOString()

    //console.log("return date", returndate)
    return returndate
  } catch (error) {
    console.error(`Error timeUtils.calculateSLAEnd`, error.message)
  }
  return ''
}

export const timeDiffWorkingDays = (
  deadlineIso,
  pointInTimeIso = null,
  holidays = [],
  includeSaturday = false,
  includeSunday = false,
  startOfDay = '09:00',
  endOfDay = '17:00'
) => {
  const deadline = new Date(deadlineIso)
  let now = new Date()
  if (pointInTimeIso) now = new Date(pointInTimeIso)
  const startTime = startOfDay.split(':')
  const endTime = endOfDay.split(':')
  const workingMinutesPerDay = (parseInt(endTime[0], 10) - parseInt(startTime[0], 10)) * 60
  let totalMinutesDifference = 0

  // Function to check if a date is a working day
  const isWorkingDay = date => {
    const dayOfWeek = date.getDay()
    const isHoliday = holidays.includes(date.toISOString().split('T')[0])
    return !isHoliday && (dayOfWeek !== 6 || includeSaturday) && (dayOfWeek !== 0 || includeSunday)
  }

  // Function to calculate minutes for the first or last partial working day
  const calculatePartialWorkingDayMinutes = (date, isStart) => {
    const workStart = new Date(date)
    workStart.setHours(parseInt(startTime[0], 10), parseInt(startTime[1], 10), 0, 0)
    const workEnd = new Date(date)
    workEnd.setHours(parseInt(endTime[0], 10), parseInt(endTime[1], 10), 0, 0)

    if (isStart) {
      // For the start day, calculate from 'now' to 'workEnd'
      return now < workEnd ? Math.min(deadline - now, workEnd - now) / (60 * 1000) : 0
    } else {
      // For the deadline day, calculate from 'workStart' to 'deadline'
      return deadline > workStart ? Math.min(deadline - workStart, deadline - workStart) / (60 * 1000) : 0
    }
  }

  let isOverdue = now > deadline

  // Start calculation
  if (!isOverdue) {
    let currentDate = now
    while (currentDate <= deadline) {
      if (isWorkingDay(currentDate)) {
        if (currentDate.toDateString() === now.toDateString()) {
          totalMinutesDifference += calculatePartialWorkingDayMinutes(currentDate, true)
        } else if (currentDate.toDateString() === deadline.toDateString()) {
          totalMinutesDifference += calculatePartialWorkingDayMinutes(currentDate, false)
        } else {
          totalMinutesDifference += workingMinutesPerDay
        }
      }
      currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1))
    }
  } else {
    // Calculate only if the deadline date is a working day
    if (isWorkingDay(deadline)) {
      totalMinutesDifference =
        calculatePartialWorkingDayMinutes(deadline, false) - calculatePartialWorkingDayMinutes(now, true)
    }
    totalMinutesDifference = -Math.abs(totalMinutesDifference) // Ensure totalMinutesDifference is negative
  }

  const absTotalMinutes = Math.abs(totalMinutesDifference)
  const days = Math.floor(absTotalMinutes / workingMinutesPerDay)
  const remainingMinutes = absTotalMinutes % workingMinutesPerDay
  const hours = Math.floor(remainingMinutes / 60)
  const mins = remainingMinutes % 60

  const displayParts = []
  if (days > 0) displayParts.push(`${days} day${days !== 1 ? 's' : ''}`)
  if (hours > 0) displayParts.push(`${hours} hour${hours !== 1 ? 's' : ''}`)
  if (mins > 0) displayParts.push(`${Math.floor(mins)} minute${mins !== 1 ? 's' : ''}`)
  const display = displayParts.length > 0 ? displayParts.join(', ') : '0 minutes'

  return {
    isOverdue,
    totalMinutes: Math.floor(totalMinutesDifference),
    days: isOverdue ? -days : days,
    hours: isOverdue ? -hours : hours,
    mins: isOverdue ? -Math.floor(mins) : Math.floor(mins),
    display
  }
}

export const isoToLocalDate = isoStringIn => {
  let date = new Date(isoStringIn)

  let day = date.getDate() // Fetch the day.
  day = day < 10 ? '0' + day : day // Add a leading zero if necessary.

  let month = date.getMonth() + 1 // Fetch the month (note: JavaScript counts months from 0-11, not 1-12).
  month = month < 10 ? '0' + month : month // Add a leading zero if necessary.

  let year = date.getFullYear() // Fetch the year.

  let formattedDate = day + '/' + month + '/' + year
  return formattedDate
}

export const isoToLocalDateTime = isoStringin => {}

/**
 * Calculates the time difference between a given ISO date string and the current date.
 * Returns an object containing the difference in days, hours, minutes, and other related info.
 *
 * @param {string} isoDateString - The target date in ISO format.
 * @returns {Object} An object containing:
 *  - {number} days: The difference in days (signed).
 *  - {number} hours: The difference in hours (signed).
 *  - {number} minutes: The difference in minutes (signed).
 *  - {number} totalHours: The total difference in hours (signed).
 *  - {number} remainingMinutes: The remaining minutes (signed).
 *  - {string} display: A human-readable string representing the difference.
 *  - {boolean} isOverdue: A flag indicating if the target date is in the past.
 */
export const getTimeDifferenceObject = isoDateString => {
  if (!isoDateString) return '...'

  const targetDate = new Date(isoDateString)
  const currentDate = new Date()

  let differenceInMilliseconds = targetDate - currentDate
  const sign = differenceInMilliseconds < 0 ? -1 : 1
  differenceInMilliseconds = Math.abs(differenceInMilliseconds)

  const days = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24))
  differenceInMilliseconds -= days * (1000 * 60 * 60 * 24)

  const hours = Math.floor(differenceInMilliseconds / (1000 * 60 * 60))
  differenceInMilliseconds -= hours * (1000 * 60 * 60)

  const minutes = Math.floor(differenceInMilliseconds / (1000 * 60))
  differenceInMilliseconds -= minutes * (1000 * 60)

  const totalHours = (days * 24 + hours) * sign
  const isOverdue = sign === -1

  const remainingMinutes = minutes * sign

  const result = {
    days: days * sign,
    hours: hours * sign,
    minutes: minutes * sign,
    totalHours: totalHours,
    remainingMinutes: remainingMinutes,
    display: `${isOverdue ? '-' : ''}D:${days} H:${hours} M:${minutes}`,
    isOverdue: isOverdue
  }
  return result
}

export const getTimeDifference = isoDateString => {
  if (!isoDateString) return '...'

  const targetDate = new Date(isoDateString)
  const currentDate = new Date()

  let differenceInMilliseconds = targetDate - currentDate
  const sign = differenceInMilliseconds < 0 ? -1 : 1
  differenceInMilliseconds = Math.abs(differenceInMilliseconds)

  const days = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24))
  differenceInMilliseconds -= days * (1000 * 60 * 60 * 24)

  const hours = Math.floor(differenceInMilliseconds / (1000 * 60 * 60))
  differenceInMilliseconds -= hours * (1000 * 60 * 60)

  const minutes = Math.floor(differenceInMilliseconds / (1000 * 60))
  differenceInMilliseconds -= minutes * (1000 * 60)

  const totalHours = (days * 24 + hours) * sign
  const isOverdue = sign === -1

  const remainingMinutes = minutes * sign

  const result = {
    days: days * sign,
    hours: hours * sign,
    minutes: minutes * sign,
    totalHours: totalHours,
    remainingMinutes: remainingMinutes,
    display: `${isOverdue ? '-' : ''}D:${days} H:${hours} M:${minutes}`,
    isOverdue: isOverdue
  }
  return result
}

export const timeDifferenceAsString = (isoStringin, thresholdInDays = null) => {
  if (isoStringin) {
    let now = new Date()
    let date = new Date(isoStringin)

    let differenceInMilliseconds = date - now

    if (isNaN(differenceInMilliseconds)) {
      return 'Invalid date'
    }

    let isPast = differenceInMilliseconds < 0
    differenceInMilliseconds = Math.abs(differenceInMilliseconds)

    let days = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24))
    let hours = Math.floor((differenceInMilliseconds / (1000 * 60 * 60)) % 24)
    let minutes = Math.floor((differenceInMilliseconds / (1000 * 60)) % 60)

    let daysStr = days === 1 ? 'day' : 'days'
    let hoursStr = hours === 1 ? 'hr' : 'hrs'
    let minutesStr = minutes === 1 ? 'min' : 'mins'

    let result = ''

    if (days > 0) {
      result += `${days}${daysStr} `
    }
    if ((thresholdInDays === null || days <= thresholdInDays) && hours > 0) {
      result += `${hours}${hoursStr} `
    }
    if ((days === 0 && hours === 0) || thresholdInDays === null) {
      result += `${minutes}${minutesStr}`
    }

    return isPast ? `${result.trim()} ago` : `in ${result.trim()}`
  }
  return 'NA'
}

export const timeDifferenceAsDays = isoStringin => {
  if (isoStringin) {
    let now = new Date()
    let date = new Date(isoStringin)

    let differenceInMilliseconds = date - now

    let days = Math.floor(differenceInMilliseconds / 1000 / 60 / 60 / 24)

    return Math.abs(days)
  }
  return 0
}

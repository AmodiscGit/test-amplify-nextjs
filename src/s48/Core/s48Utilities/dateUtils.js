export const getLocalDate = isoDate => {
  if (!isoDate) {
    return 'NA'
  }
  try {
    const localDate = new Date(isoDate)

    const localDateTimeWithoutSeconds = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(localDate.getDate()).padStart(2, '0')} ${String(localDate.getHours()).padStart(2, '0')}:${String(
      localDate.getMinutes()
    ).padStart(2, '0')}`
    if (localDateTimeWithoutSeconds.indexOf('NaN') > -1) {
      return 'NA'
    }
    return localDateTimeWithoutSeconds
  } catch (error) {
    return 'NA'
  }
}

export const getLocalDateDayFirst = isoDate => {
  if (!isoDate) {
    return 'NA'
  }
  try {
    const localDate = new Date(isoDate)

    const localDateTimeWithoutSeconds = `${String(localDate.getDate()).padStart(2, '0')}-${String(
      localDate.getMonth() + 1
    ).padStart(2, '0')}-${localDate.getFullYear()} / ${String(localDate.getHours()).padStart(2, '0')}:${String(
      localDate.getMinutes()
    ).padStart(2, '0')}`
    if (localDateTimeWithoutSeconds.indexOf('NaN') > -1) {
      return 'NA'
    }
    return localDateTimeWithoutSeconds
  } catch (error) {
    return 'NA'
  }
}

export const daysToIsoDate = isoDate => {
  const currentDate = new Date()
  currentDate.setHours(0, 0, 0, 0) // Set to start of current day

  const targetDate = new Date(isoDate)
  targetDate.setHours(0, 0, 0, 0) // Set to start of target day

  const differenceInTime = targetDate - currentDate
  const differenceInDays = differenceInTime / (1000 * 3600 * 24)

  return Math.round(differenceInDays)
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

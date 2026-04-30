import React, { useEffect } from 'react'
import inputBase from '../hocs/InputHOC'
import TextField from '@mui/material/TextField'
import { rangeAnalysis } from 'src/s48/Utilities/timeUtils'

class RangeWeeksControl extends React.PureComponent {
  componentDidUpdate(prevProps) {
    const { prop, formObject, setProperty } = this.props
    const { fromKey, toKey } = prop
    const startDate = formObject[fromKey]
    const endDate = formObject[toKey]
    const prevStartDate = prevProps.formObject[fromKey]
    const prevEndDate = prevProps.formObject[toKey]

    if (startDate !== prevStartDate || endDate !== prevEndDate) {
      const result = rangeAnalysis(startDate, endDate)
      console.log('Range changed', result)
      if (prop.persistence) {
        if (prop.persistence?.key) {
          console.log('Range changed - formObject', formObject)
          if (formObject[prop.persistence.key] != result.weeks) {
            console.log('Range changed - persist key', prop.persistence?.key)
            console.log('Range changed - existing value', formObject[prop.persistence.key])
            console.log('Range changed - new value', result.weeks)
            setProperty(prop.persistence.key, result.weeks.toString(), prop)
          }
        }
      }
    }
  }

  render() {
    const { prop, formObject, sx } = this.props
    const { label, fromKey, toKey } = prop
    const startDate = formObject[fromKey]
    const endDate = formObject[toKey]
    const { weeks } = rangeAnalysis(startDate, endDate)

    return (
      <TextField
        label={label}
        value={weeks || ''}
        name={prop.key}
        key={`weekrange-${prop.key}`}
        variant='standard'
        fullWidth
        autoComplete='off'
        inputProps={{ readOnly: true }}
        sx={sx}
      />
    )
  }
}

export default inputBase(RangeWeeksControl)

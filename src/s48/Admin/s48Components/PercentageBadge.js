// ValueBadge.js
import React from 'react'
import PropTypes from 'prop-types'
import Badge from '@mui/material/Badge'
import { styled } from '@mui/material/styles'

// Styled Badge component
const StyledBadge = styled(Badge)(({ theme, isnegative, iszero }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: iszero === 'true' ? 'orange' : isnegative === 'true' ? '#dc3545' : '#28a745',
    color: '#fff'
  }
}))

const PercentageBadge = ({ value }) => {
  // Extract numeric value
  const numericValue = parseFloat(value)
  const isNegative = numericValue < 0
  const isZero = numericValue === 0

  return (
    <StyledBadge
      badgeContent={value}
      sx={{ marginLeft: '15px' }}
      isnegative={isNegative.toString()}
      iszero={isZero.toString()}
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right'
      }}
    ></StyledBadge>
  )
}

PercentageBadge.propTypes = {
  value: PropTypes.string.isRequired // Expecting a string like '-7.4%' or '+5.2%'
}

export default PercentageBadge

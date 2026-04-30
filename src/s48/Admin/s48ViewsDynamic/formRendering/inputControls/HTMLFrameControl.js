import React from 'react'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import inputBase from '../hocs/InputHOC'

class HTMLFrameControl extends React.PureComponent {
  render() {
    const { label, value, prop, isDisabled, hasError, errorStyle } = this.props

    // Get URL from either the value or from prop settings
    const url =
      value || prop?.frameSettings?.url || 'https://find-and-update.company-information.service.gov.uk/company/03473370'
    const height = prop?.frameSettings?.height || '100%'
    const width = prop?.frameSettings?.width || '100%'
    const title = prop?.frameSettings?.title || 'HTML Frame'
    const allowFullScreen = prop?.frameSettings?.allowFullScreen || false

    // Handle changes if needed (unlikely for an iframe)

    return (
      <iframe
        src={url}
        title={title || `frame-${prop.key}`}
        width={width}
        height={height}
        style={{
          border: 'none',
          opacity: isDisabled ? 0.7 : 1,
          ...(hasError && hasError() ? errorStyle : {})
        }}
        allowFullScreen={allowFullScreen}
      />
    )
  }
}

// Apply inputBase HOC to integrate with form system
export default inputBase(HTMLFrameControl)

// If you also want hook functionality:
// export default inputBase(inputControlHOC(HTMLFrameControl))

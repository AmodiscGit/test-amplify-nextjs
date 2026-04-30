import React from 'react'
import Tooltip from '@mui/material/Tooltip'
import Icon from 'src/@core/components/icon'

const LabelWithIcons = ({ prop, isVisible, hasError, canUpdate, devMode }) => {
  return (
    <span>
      {isVisible === false ? (
        <Icon
          icon='gridicons:not-visible'
          fontSize={'15'}
          style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
        />
      ) : null}
      {hasError ? (
        <Icon
          icon='bxs:error'
          fontSize={'15'}
          style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
        />
      ) : (
        '> '
      )}
      {`${prop?.label ?? prop.key} `}
      {canUpdate === false ? (
        <Tooltip title='Read only'>
          <Icon
            icon='material-symbols:lock-outline'
            fontSize={'15'}
            style={{ marginTop: '-5px', verticalAlign: 'middle' }}
          />
        </Tooltip>
      ) : null}
      {prop?.type && prop.type.indexOf('CALC') > -1 ? (
        <Tooltip title='Calculated field'>
          <Icon icon='solar:calculator-linear' fontSize={'17'} style={{ marginTop: '-4px', verticalAlign: 'middle' }} />
        </Tooltip>
      ) : null}
      {prop?.type && prop.type.indexOf('OBJ') === 0 ? (
        <Tooltip title='Object reference field'>
          <Icon icon='flowbite:link-outline' fontSize={'17'} style={{ marginTop: '-4px', verticalAlign: 'middle' }} />
        </Tooltip>
      ) : null}
      {devMode === true && ` // key: ${prop.key}`}
    </span>
  )
}

export default LabelWithIcons

import Alert from '@mui/material/Alert'

export const AlertControl = props => {
  const { prop } = props
  return (
    <Alert severity={prop?.severity ?? 'info'} variant={prop?.variant ?? 'filled'}>
      {prop?.label ?? '!ADD THE label PROPERTY TO THE CONTROL TO SHOW ALERT TEXT HERE!'}
    </Alert>
  )
}

export default AlertControl

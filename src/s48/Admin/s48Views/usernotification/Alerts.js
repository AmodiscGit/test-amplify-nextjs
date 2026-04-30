import { useState, useEffect } from 'react'
import Alert from '@mui/material/Alert'

export const Alerts = props => {
  const { store, dispatch, abilitiesCan } = props
  const [accessAlert, setAccessAlert] = useState(null)

  useEffect(() => {
    if (store?.selectedObject && store?.selectedWfNodeObject) {
      if (store.selectedWfNodeObject?.group) {
        const abil = [
          {
            action: 'update',
            subject: store.selectedWfNodeObject?.group
          }
        ]
        // const cando = abilitiesCan(abil)
        // if (cando !== true) {
        //   setAccessAlert(`You have read only access to this information. Group responsible: ${store.selectedWfNodeObject?.group}`)
        // }
      } else {
        setAccessAlert(null)
      }
    } else {
      setAccessAlert(null)
    }
  }, [store?.selectedObject, store?.selectedWfNodeObject])

  return (
    <>
      {store?.formValidation?.valid === false &&
      store?.storeLock === false &&
      store?.drawerOpen === true &&
      !store?.modalEditorObId ? (
        <Alert severity='error' variant='filled' sx={{ marginTop: '5px', width: '100%' }}>
          <b>FORM INCOMPLETE</b>
          {store.formValidation.allMessages.map((item, index) => (
            <p key={index}>{item}</p>
          ))}
        </Alert>
      ) : null}
      {store?.uiErrorMessage ? (
        <Alert severity='error' variant='filled' sx={{ marginTop: '5px', width: '100%' }}>
          {store?.uiErrorMessage}
        </Alert>
      ) : null}
      {store?.uiWarningMessage ? (
        <Alert severity='warning' variant='filled' sx={{ marginTop: '5px', width: '100%' }}>
          {store?.uiWarningMessage}
        </Alert>
      ) : null}
      {accessAlert ? (
        <Alert severity='warning' variant='filled' sx={{ marginTop: '5px', width: '100%' }}>
          {accessAlert}
        </Alert>
      ) : null}
      {store?.selectedWfNodeObject?.ntu ? (
        <Alert severity='info' variant='filled' sx={{ marginTop: '5px', width: '100%' }}>
          {store?.selectedWfNodeObject?.ntu}
        </Alert>
      ) : null}
    </>
  )
}

export default Alerts

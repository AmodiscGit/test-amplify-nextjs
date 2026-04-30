import { useState, useEffect } from 'react'
import RawJSONEditor from './RawJSONEdit'

export const ValidationEditor = props => {
  console.log('ValidationEditor props', props)
  const { value } = props
  const [validationObj, setValidationObj] = useState()

  useEffect(() => {
    if (value) {
      setValidationObj(value?.validation)
    }
  }, [value])

  const onCompleteJSONUpdate = () => {}

  const applyChange = () => {}

  return <RawJSONEditor value={validationObj} label={'Validaiton JSON'} onApply={onCompleteJSONUpdate} />
}

export default ValidationEditor

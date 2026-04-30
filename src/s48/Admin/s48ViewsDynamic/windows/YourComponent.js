// YourComponent.jsx
import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const YourComponent = props => {
  console.log('YourComponent props', props)
  const { stateName } = props
  const commonStore = useSelector(state => state.common)
  const [thisStore, setThisStore] = useState(null)

  useEffect(() => {
    //console.log('[commonStore.states] stateName', stateName)
    if (!thisStore && commonStore.states[stateName]) {
      setThisStore(commonStore.states[stateName])
    }
  }, [commonStore.states])

  // useEffect(() => {
  //   if (thisStore) {
  //     console.log('thisStore', thisStore)
  //   }
  // }, [thisStore])

  return <div>Content inside the window {thisStore?.formObject?.objName ?? 'Loading'}</div>
}

export default YourComponent

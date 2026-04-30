import chalk from 'chalk'
import { useDispatch } from 'react-redux'
import { handleDynamicAction } from 'src/s48/Store/slices/global'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const log = (message, ...args) => {
  console.log(chalk.black.bgMagentaBright(`🚀 useActions: ${message} `), ...args)
}

export const useActions = () => {
  const dispatch = useDispatch()
  const { closeWindow } = useWindowManager()

  const dynamicAction = (action, object) => {
    log(`action fired for`, { action, object })
    dispatch(handleDynamicAction({ dynamicAction: action, object }))
    if (action?.closeWindow === true) {
      closeWindow(object?.obId)
    }
  }

  // const archiveObject = (object) => {
  //   //will have to construct dynamic action object
  //   const action = { type: 'ARCHIVE_OBJECT', closeWindow: true }
  //   log(`Archiving object`, object)
  //    dispatch(handleDynamicAction({ dynamicAction: action, object }))

  // }

  return { dynamicAction }
}

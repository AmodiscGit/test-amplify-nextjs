/* eslint-disable padding-line-between-statements */
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { getContextStore } from './helperFuncs/stateName'
import { log, logd, loge, logw } from './helperFuncs/logFuncs'

import { emitLocalUserWatchingPingBack } from 'src/s48/Admin/s48Emitters/localEmits'
import { addWatcherState, removeWatcherState } from 'src/s48/Store/slices/rtu'
import { emitToastMessage } from 'src/s48/Admin/s48Emitters/toastEmitters'

//handles common/watchersArrayAdd/pending
//This is to do with the list of users watching the selected object
//Takes {userId: '', userName: '', stateName}
export const objectWatchersMid = store => next => async action => {
  if (action.type === 'common/watchersArrayAdd/pending') {
    //will look at all the states - check if the selectedObject exists then alter the watcher array..
    try {
      const { dispatch } = store
      const params = action.meta.arg
      //logd(action.type, `params`, params)
      const { common } = store.getState()
      if (common.states) {
        //iteerates all the states...
        for (const [key, value] of Object.entries(common.states)) {
          //if the selected object in that state matches the emitData.obId
          if (params?.emitData?.obId === common.states[key]?.selectedObject?.obId) {
            //if we are looking at this object!
            let workingWatcherArray = [...common.states[key]?.selectedObjectWatchers]
            //logd(action.type, `workingWatcherArray...`, workingWatcherArray)
            const existingWatcherIndex = workingWatcherArray.findIndex(watcher => watcher.id === params.userId)
            if (existingWatcherIndex === -1) {
              //WE SHOULDNT GET A LOOP AS IT ONLY FIRES IF THE USER IS NOT IN THE
              if (params.emitData.type !== 'USER_WATCH_PING') {
                //we ping back to the origin to tell them we are also watching...
                emitLocalUserWatchingPingBack(common.states[key]?.selectedObject)
              }
              emitToastMessage(`${params.emitData.userName} is watching this`)
              //logd(action.type, `pushing to workingWatcherArray...`, params)
              workingWatcherArray.push({
                id: params.emitData.userId,
                name: params.emitData.userName,
                timeStamp: Date.now()
              })
              // Also reflect in canonical rtu store
              try {
                const obId = params?.emitData?.obId || common.states[key]?.selectedObject?.obId
                dispatch(
                  addWatcherState({
                    obId,
                    user: { id: params.emitData.userId, name: params.emitData.userName, timeStamp: Date.now() }
                  })
                )
              } catch {}
              //OK WE ADD THEM... BUT WE NEED TO PING BACK SO THEY CAN SEE WE ARE ALSO LOOKING
              //TODO: Emit toast!
            }
          }
        }
      }
    } catch (error) {
      loge(action.type, 'Error', error.message)
    }
  }
  if (action.type === 'common/watchersArrayRemove/pending') {
    try {
      const { dispatch } = store
      const params = action.meta.arg
      //logd(action.type, `params`, params)
      const { common } = store.getState()
      if (common.states) {
        //logd(action.type, "common.states")
        for (const [key, value] of Object.entries(common.states)) {
          //logd(action.type, "Store state... name", key)
          if (params?.emitData?.obId === common.states[key]?.selectedObject?.obId) {
            //logd(action.type, "Obj match... name", key)
            let workingWatcherArray = [...common.states[key]?.selectedObjectWatchers]
            //logd(action.type, `workingWatcherArray...`, workingWatcherArray)
            const existingWatcherIndex = workingWatcherArray.findIndex(watcher => watcher.id === params.userId)
            if (existingWatcherIndex > -1) {
              //logd(action.type, `found user to remove...`, existingWatcherIndex)
              emitToastMessage(`${params.emitData.userName} has left`)
              workingWatcherArray.splice(existingWatcherIndex, 1)
              // Also reflect in canonical rtu store
              try {
                const obId = params?.emitData?.obId || common.states[key]?.selectedObject?.obId
                dispatch(removeWatcherState({ obId, userId: params.emitData.userId }))
              } catch {}
            }
          }
        }
      }
    } catch (error) {
      loge(action.type, 'Error', error.message)
    }
  }
  const result = next(action)
  return result
}

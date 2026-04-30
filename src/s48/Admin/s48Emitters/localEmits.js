import { store } from 'src/store'

import { appUserEmitter } from 'src/s48/Core/s48Emitters/remote/userEmitters'
import chalk from 'chalk'

//USER EMITS
//local/enter remote/enter
export const emitLocalUserWatching = (object, message = 'User watching object') => {
  const state = store.getState()
  const user = state.securityStore.user
  const scope = 'local'
  const type = 'enter'
  //console.log("emitLocalUserWatching state", state)
  console.log(chalk.black.bgYellowBright('>>>> EVENT EMIT >>>>>>>>>>>>>>>>>>>>'))
  console.log(chalk.black.bgYellowBright('>>-- userWatchEvent.. enter/local', object.obId))
  //this is consumed by the gql sub trigger as its local
  const eid = new Date().getTime()
  appUserEmitter.emit('userWatchEvent', { eid, user, object, type, scope, message, store: state.common })
}

export const emitLocalUserLeaving = (object, message = 'User leaving object') => {
  try {
    console.log(chalk.black.bgYellowBright('>>>> EVENT EMIT >>>>>>>>>>>>>>>>>>>>'))
    console.log(chalk.black.bgYellowBright('>>-- userWatchEvent.. leave/local', object.obId))
    const state = store.getState()
    const user = state.securityStore.user
    const scope = 'local'
    const type = 'leave'
    const eid = new Date().getTime()
    appUserEmitter.emit('userWatchEvent', { eid, user, object, type, scope, message, store: state.common })
  } catch (error) {
    console.log('EMIT Error: emitLocalUserLeaving', error.message)
  }
}

export const emitLocalUserWatchingPingBack = (object, message = '') => {
  //this is called from the middleware layer to send back to the user who opened the same doc...
  const state = store.getState()
  const user = state.securityStore.user
  const scope = 'local'
  //console.log("emitLocalUserWatching state", state)
  console.log(chalk.black.bgYellowBright('>>>> EVENT EMIT >>>>>>>>>>>>>>>>>>>>'))
  console.log(chalk.black.bgYellowBright('>>-- userWatchEvent.. watch_ping', object.obId))
  //this is consumed by the gql sub trigger as its local
  const eid = new Date().getTime()
  appUserEmitter.emit('userWatchEvent', { eid, user, object, type: 'watch_ping', scope, message, store: state.common })
}

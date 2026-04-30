/* eslint-disable padding-line-between-statements */
// emitter.js
// https://www.npmjs.com/package/eventemitter3
// To manage pushing events out to subscribers of the emitter
// good to push messages from gql subscriptions
import EventEmitter from 'eventemitter3'
import { store } from 'src/store'
import { selectWatchersByObId } from 'src/s48/Store/slices/rtu'
import chalk from 'chalk'
export const appFormControlEmitter = new EventEmitter() //for any updates to objects

export const emitFormFocusLocal = (obId, prop, stateName, appStore) => {
  try {
    const state = store.getState()
    const watchers = selectWatchersByObId(state, obId)
    if (watchers.length) {
      const user = state.securityStore.user
      console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`))
      console.log(chalk.black.bgYellowBright('>>-- formControlFocus LOCAL >>>>'), obId, prop, stateName)
      const eid = new Date().getTime()
      const emitParams = {
        eid: eid,
        obId: obId,
        user: user,
        propKey: prop.key,
        type: 'formControlFocus',
        scope: 'local',
        store: state.common,
        stateName: stateName
      }
      appFormControlEmitter.emit('formControlFocus', emitParams)
    }
  } catch (error) {
    console.error('Error emitting formControlFocus', error.message)
  }
}

export const emitFormFocusRemote = (obId, prop, stateName, UserName, appStore) => {
  try {
    const state = store.getState()
    const watchers = selectWatchersByObId(state, obId)
    if (watchers.length) {
      const user = state.securityStore.user
      console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`))
      console.log(chalk.black.bgYellowBright('>>-- formControlFocus REMOTE >>>>'), obId, prop, stateName)
      // const eid = new Date().getTime()
      // const emitParams = {
      //   eid: eid,
      //   obId: obId,
      //   user: user,
      //   prop: prop.key,
      //   type: 'formControlFocus',
      //   scope: 'local',
      //   store: state.common,
      //   stateName: stateName,
      // }
      // appFormControlEmitter.emit('formControlFocusRemote', emitParams)
    }
  } catch (error) {
    console.error('Error emitting formControlFocusRemote', error.message)
  }
}

export const emitFormUnFocusLocal = (obId, prop, stateName, appStore) => {
  try {
    const state = store.getState()
    const watchers = selectWatchersByObId(state, obId)
    if (watchers.length) {
      const user = state.securityStore.user
      console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`))
      console.log(chalk.black.bgYellowBright('>>-- formControlUnFocus LOCAL >>>>'), obId, prop, stateName)
      const eid = new Date().getTime()
      const emitParams = {
        eid: eid,
        obId: obId,
        user: user,
        propKey: prop.key,
        type: 'formControlUnFocus',
        scope: 'local',
        store: state.common,
        stateName: stateName
      }
      appFormControlEmitter.emit('formControlUnFocus', emitParams)
    }
  } catch (error) {
    console.error('Error emitting formControlUnFocus', error.message)
  }
}

export const emitFormUnFocusRemote = (obId, prop, stateName, appStore) => {
  try {
    const state = store.getState()
    const watchers = selectWatchersByObId(state, obId)
    if (watchers.length) {
      const user = state.securityStore.user
      console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`))
      console.log(chalk.black.bgYellowBright('>>-- formControlUnFocus REMOTE >>>>'), obId, prop, stateName)
      // const eid = new Date().getTime()
      // const emitParams = {
      //   eid: eid,
      //   obId: obId,
      //   user: user,
      //   propKey: prop.key,
      //   type: 'formControlUnFocus',
      //   scope: 'local',
      //   store: state.common,
      //   stateName: stateName,
      // }
      // appFormControlEmitter.emit('formControlUnFocusRemote', emitParams)
    }
  } catch (error) {
    console.error('Error emitting formControlUnFocus', error.message)
  }
}

//NOT CURRENTLY USED....
//type: local/edit  remote/edit
//called when a relevant form control is edited
export const emitFormControlChangeLocal = (obId, propKey, value, stateName) => {
  try {
    const state = store.getState()
    const user = state.securityStore.user
    console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`))
    console.log(chalk.black.bgYellowBright('>>-- formControlChange LOCAL >>>>'), propKey, value)
    const eid = new Date().getTime()
    const emitParams = {
      eid: eid,
      obId: obId,
      user: user,
      propKey: propKey,
      type: 'formControlEdit',
      value: value,
      scope: 'local',
      store: state.common,
      stateName: stateName
    }
    appObjectDataEmitter.emit('formControlChange', emitParams)
  } catch (error) {
    console.error('Error emitting formControlChange', error.message)
  }
}

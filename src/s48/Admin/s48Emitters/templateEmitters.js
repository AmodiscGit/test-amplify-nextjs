/* eslint-disable padding-line-between-statements */
// emitter.js
// https://www.npmjs.com/package/eventemitter3
// To manage pushing events out to subscribers of the emitter
// good to push messages from gql subscriptions
import EventEmitter from 'eventemitter3'
import { store } from 'src/store'
import { emitToastMessage } from './toastEmitters'
import chalk from 'chalk'
const disableRemoteEmits = false

export const appTemplateEmitter = new EventEmitter() //for any updates to templates

//type: local/edit  remote/edit
//called when a template or overrides are edited on a template node... we primarily want the template to reload as a result of this...
export const emitTemplateLocalNodeEditEvent = (
  nodeId,
  message = 'Template node edited locally',
  type = 'edit',
  stateName,
  caller = 'Not set'
) => {
  try {
    const state = store.getState()
    const user = state.securityStore.user
    console.log(chalk.black.bgYellowBright(`>>>> EVENT EMIT >>>>>>> type`), type)
    console.log(chalk.black.bgYellowBright('>>-- templateNodeEditEvent nodeId LOCAL >>>>'), nodeId)
    console.log(chalk.black.bgYellowBright(`>>-- caller:  >>>>>>>>>`), caller)
    const eid = new Date().getTime()
    const emitParams = {
      eid: eid,
      nodeId: nodeId,
      type: type,
      scope: 'local',
      message: message,
      store: state.common,
      stateName: stateName,
      gqlEvent: null
    }
    appTemplateEmitter.emit('templateNodeEditEvent', emitParams)
    //TODO: need to send a gql transmission to let other users know of the edit
    //emitToastMessage("Action successful", templateId, object.objName, user.userName, 2000, 'success')
  } catch (error) {
    console.error('Error emitting templateNodeEditEvent', error.message)
  }
}

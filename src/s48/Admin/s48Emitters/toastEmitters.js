/* eslint-disable padding-line-between-statements */
// emitter.js
// https://www.npmjs.com/package/eventemitter3
// To manage pushing events out to subscribers of the emitter
// good to push messages from gql subscriptions
import EventEmitter from 'eventemitter3'
import { store } from 'src/store'
import chalk from 'chalk'

export const appMessageEmitter = new EventEmitter()


export const emitToastMessage = (message, obId = null, objectName = null, userName = null, duration = 5000, type, customId = null) => {
  try {
    //console.log(chalk.black.bgYellowBright(">>-- EVENT EMIT: toastMessage..", obId))
    const messageId = new Date().getTime()
    appMessageEmitter.emit('toastMessage', { messageId, message, obId, objectName, userName, duration, type, customId })
  } catch (error) {
    console.log("EMIT Error: emitToastMessage, name:toastMessage", error.message)
  }
}

export const emitDismissToastMessage = (id) => {
  try {
    //console.log(chalk.black.bgYellowBright(">>-- EVENT EMIT: toastMessageDismiss..", id))
    appMessageEmitter.emit('toastMessageDismiss', { id })
  } catch (error) {
    console.log("EMIT Error: emitDismissToastMessage, name:toastMessageDismiss ", error.message)
  }
}



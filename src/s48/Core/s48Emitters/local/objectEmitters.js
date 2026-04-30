/* eslint-disable padding-line-between-statements */
// emitter.js
// https://www.npmjs.com/package/eventemitter3

// To manage pushing events out to subscribers of the emitter
// good to push messages from gql subscriptions
// there are 2 types of emission scope. local or remote
// remote emissions are triggered from a gqlSubscription
// and signify a change that had occurred in another window or location
import { appObjectDataEmitter } from '../emitterWorkerServiceClass' //for any updates to objects

const disableLocalEmits = false

//called by gql subscription...
//this is used to notify the app that an object was edited elsewhere
//this is called when something is sucessfully edited locally
//principally called from the gql mutations
export const emitObjectLocalEditEvent = (object, message = 'Object edited', emitData, type = 'edit') => {
  //this is where we need to identify the instance of the OVERALL store
  if (disableLocalEmits === false) {
    const eid = new Date().getTime() //this can be used to identify all sorts of messages
    const emitParams = {
      eid: eid,
      object: object,
      type: type,
      scope: 'local',
      message: message,
      store: null,
      instanceId: emitData.instanceId,
      stateName: emitData.stateName
    }
    appObjectDataEmitter.emit('objectEditEvent', emitParams)
  } else {
    console.warn(`Local emits are disabled`)
  }
}

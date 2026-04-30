/* eslint-disable padding-line-between-statements */
// emitter.js
// https://www.npmjs.com/package/eventemitter3
// To manage pushing events out to subscribers of the emitter
// good to push messages from gql subscriptions
import { appUserEmitter } from '../emitterWorkerServiceClass'

//this is called from the gql subscription... its when we get a message
//from server that a user is watching an object...
export const emitRemoteUserWatching = (userName, userId, userInitials, obId, vid, type, scope = "remote", message = "Remote user watching object") => {
  const eid = new Date().getTime()
  appUserEmitter.emit('userWatchEvent', { eid, userName, userId, userInitials, obId, vid, type, scope, message })
}

//this is called from the gql subscription...
export const emitRemoteUserLeaving = (userName, userId, userInitials, obId, vid, type, scope = "remote", message = "Remote user watching object") => {
  const eid = new Date().getTime()
  appUserEmitter.emit('userWatchEvent', { eid, userName, userId, userInitials, obId, vid, type, scope, message })
}





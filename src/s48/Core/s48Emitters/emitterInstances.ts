//centralised location for all the eventemitter3 instances
import EventEmitter from 'eventemitter3'

//to emit events related to object changes
export const appObjectDataEmitter = new EventEmitter()

export const appNotifications = new EventEmitter()

//to emit events related to user changes
export const appUserEmitter = new EventEmitter()

export const appObjectRemoteUserEmitter = new EventEmitter()

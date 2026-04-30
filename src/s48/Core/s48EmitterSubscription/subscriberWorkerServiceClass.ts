//Accessed as a worker service from s48WorkerServices/workerServices
//So to use:
//import { emitterWorkerService, emitterSubscriberWorkerService } from 'src/s48/Core/s48WorkerServices/workerServices'
//and add this line: emitterObjectSubscriberWorkerService.addListener(this);
//then implement the method: objectEditEvent which is passed the emitData

import { appObjectDataEmitter } from '../s48Emitters/emitterInstances'
import { appUserEmitter } from '../s48Emitters/emitterInstances'

const enableLog = false
export class ObjectSubscriberWorkerService {
  private listeners: Array<any>

  constructor() {
    logInfo(' core singleton created >>>>>>', 'ok')
    this.listeners = []

    this.handleObjectEditEventEmission = this.handleObjectEditEventEmission.bind(this)
    appObjectDataEmitter.on('objectEditEvent', this.handleObjectEditEventEmission)

    this.handleObjectRemoteEditEventEmission = this.handleObjectRemoteEditEventEmission.bind(this)
    appObjectDataEmitter.on('objectRemoteEditEvent', this.handleObjectRemoteEditEventEmission)

    this.handleUserLocalWatchEventEmission = this.handleUserLocalWatchEventEmission.bind(this)
    appUserEmitter.on('userLocalWatchEvent', this.handleUserLocalWatchEventEmission)

    this.handleUserRemoteWatchEventEmission = this.handleUserRemoteWatchEventEmission.bind(this)
    appUserEmitter.on('userRemoteWatchEvent', this.handleUserRemoteWatchEventEmission)
  }

  addListener(listener: any) {
    this.listeners.push(listener)
  }

  removeListener(listener: any) {
    this.listeners = this.listeners.filter(l => l !== listener)
  }

  handleObjectEditEventEmission(emitData: any) {
    logInfo(` EVENT IN handleEditEvent...`, emitData)
    this.notifyListeners('objectEditEvent', emitData)
  }

  handleObjectRemoteEditEventEmission(emitData: any) {
    logInfo(` EVENT IN handleEditEvent...`, emitData)
    this.notifyListeners('objectRemoteEditEvent', emitData)
  }

  handleUserLocalWatchEventEmission(emitData: any) {
    logInfo(` EVENT IN handleUserWatchEvent..`, emitData)
    this.notifyListeners('userLocalWatchEvent', emitData)
  }

  handleUserRemoteWatchEventEmission(emitData: any) {
    logInfo(` EVENT IN handleEditEvent...`, emitData)
    this.notifyListeners('userRemoteWatchEvent', emitData)
  }

  notifyListeners(eventType: string, emitData: any) {
    this.listeners.forEach(listener => {
      if (typeof listener[eventType] === 'function') {
        listener[eventType](emitData)
      }
    })
  }
}

const logInfo = (message: string, object: any) => {
  if (enableLog) {
    console.log(`#### CORE: SubscriberWorkerService ${message}`, object)
  }
}

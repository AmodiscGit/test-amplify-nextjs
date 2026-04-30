import { emitterObjectSubscriberWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices' // Adjust the path as necessary
import * as rtuFuncs from '../rtu'
import { addWatcherState, removeWatcherState } from '../rtu'
//import { handleObjectEmission } from '../lists'
import chalk from 'chalk'

const enableLog = false

const log = (message, object) => {
  if (enableLog) {
    console.log(chalk.bgYellowBright.black(`StoreObjectSubscriptionClass ${message}`), object)
  }
}

//THIS IS WHERE WE SUBSCRIBE TO RAISED EMITS FROM CORE WORKER SERVICES REGARDING
//OBJECTS AND CAN ALTER THE STATE VIA DISPATCHES
// Ideally we always want to alter the state rather than manage inside the
// components as it gives us a reliable and centralised way to update the interfaces
// as long as we are looking for the right state changes in the components we can forget about
// handling actual emits form emitter3

//this is instanciated in the commonAppRoot
export class StoreObjectSubscriptionClass {
  static instance = null

  static getInstance(dispatch) {
    //SINGLETON PATTERN
    if (!StoreObjectSubscriptionClass.instance) {
      StoreObjectSubscriptionClass.instance = new StoreObjectSubscriptionClass(dispatch)
    }
    return StoreObjectSubscriptionClass.instance
  }

  constructor(dispatch) {
    if (StoreObjectSubscriptionClass.instance) {
      throw new Error('ADMIN: You can only create one instance of StoreObjectSubscriptionClass!')
    }
    console.log(chalk.bgYellowBright.black('#### ADMIN: StoreObjectSubscriptionClass singleton instance'))
    this.subManagerId = new Date().toTimeString()
    this.dispatch = dispatch

    // Use ObjectSubscriberWorkerService for handling object edit events
    emitterObjectSubscriberWorkerServiceInst.addListener(this)
  }

  // The method name should match the event type handled by ObjectSubscriberWorkerService
  objectEditEvent(emitData) {
    try {
      log(`#### ADMIN INCOMING LOCAL EMIT EVENT objectEditEvent. emitData:`, emitData)
      if (emitData.scope === 'local' && emitData.object) {
        this.dispatch(rtuFuncs.processLocalEmit({ emitData }))
        //this.dispatch(handleObjectEmission({ emitData }))
      }
    } catch (error) {
      console.error('Error in StoreObjectSubscriptionClass objectEditEvent', error.message)
    }
  }

  objectRemoteEditEvent(emitData) {
    try {
      if (emitData.scope === 'remote') {
        log(`#### ADMIN INCOMING >>> REMOTE EMIT EVENT objectRemoteEditEvent. emitData:`, emitData)
        this.dispatch(rtuFuncs.processRemoteEmit({ emitData }))
        //this.dispatch(handleObjectEmission({ emitData }))
      }
    } catch (error) {
      console.error('Error in StoreObjectSubscriptionClass objectRemoteEditEvent', error.message)
    }
  }

  userRemoteWatchEvent(emitData) {
    try {
      if (emitData.scope === 'remote') {
        log(`#### ADMIN INCOMING >>> REMOTE EMIT EVENT objectRemoteEditEvent. emitData:`, emitData)
        const obId = emitData?.object?.obId || emitData?.obId
        const userId = emitData?.user?.id || emitData?.user?.sub || emitData?.userId
        const userName = emitData?.user?.name || emitData?.user?.username || emitData?.userName
        if (!obId || !userId) return
        switch (emitData?.type) {
          case 'enter':
          case 'watch':
          case 'watch_ping':
            this.dispatch(addWatcherState({ obId, user: { id: userId, name: userName, timeStamp: Date.now() } }))
            break
          case 'leave':
            this.dispatch(removeWatcherState({ obId, userId }))
            break
          default:
            break
        }
      }
    } catch (error) {
      console.error('Error in StoreObjectSubscriptionClass objectRemoteEditEvent', error.message)
    }
  }
}

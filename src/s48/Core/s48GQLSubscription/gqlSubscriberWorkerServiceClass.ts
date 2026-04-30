import { cacheInstance } from 'src/s48/Core/s48Caching/cache'
import { setupOnSubscriptionTrigger } from 'src/s48/Core/s48GQL/subscription/subscriptionGeneral'
import { appObjectDataEmitter } from 'src/s48/Core/s48Emitters/emitterInstances'
import { appUserEmitter } from 'src/s48/Core/s48Emitters/emitterInstances'
import { emitterWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
//Responsible for triggering and receiving the qglSubscription stuff

export class gqlSubscriptionWorkerService {
  logging: Boolean
  private pushCache: ReturnType<typeof cacheInstance>
  disableGQLPush: Boolean
  disableRemoteEmits: Boolean
  gqlSubscriptionListener: any

  constructor(enableLog: Boolean = true) {
    console.debug('CORE: $$$$ gqlSubscriptionWorkerService singleton created $$$$')
    this.logging = enableLog ?? true
    this.gqlSubscriptionListener = null
    this.pushCache = cacheInstance(5000, 'gqlSubCache') //to avoid multiple subscription...
    this.disableGQLPush = false
    appObjectDataEmitter.on('objectEditEvent', this.triggerSubscription)
    appUserEmitter.on('userLocalWatchEvent', this.triggerSubscription)
  }

  initiateGQLSubscription = () => {
    if (!this.gqlSubscriptionListener) {
      this.gqlSubscriptionListener = setupOnSubscriptionTrigger(this.onGQLSubscription)
    }
  }

  terminateGQLSubscription = () => {
    try {
      if (this.gqlSubscriptionListener && typeof this.gqlSubscriptionListener.unsubscribe === 'function') {
        this.gqlSubscriptionListener.unsubscribe()
      }
    } catch (err) {
      console.error('Error terminating GQL subscription', err)
    } finally {
      this.gqlSubscriptionListener = null
    }
  }

  onGQLSubscription = (gqlEvent: any) => {
    switch (gqlEvent.subType) {
      case 'archive':
      case 'edit': {
        //console.debug(`CORE: $$$$ GQL  SUBSCRIPTION GQL EVENT IN (OBJECT EDIT )$$$$ gqlEvent`, gqlEvent)
        emitterWorkerServiceInst.emitObjectRemoteEditEvent(gqlEvent)
        break
      }
      case 'watch': {
        console.debug(`CORE: $$$$ GQL SUBSCRIPTION GQL EVENT IN (USER WATCH)$$$$ gqlEvent`, gqlEvent)
        emitterWorkerServiceInst.emitUserWatchRemoteEvent(gqlEvent)
        break
      }
      case 'leave': {
        console.debug(`CORE: $$$$ GQL SUBSCRIPTION GQL EVENT IN (USER LEAVE)$$$$ gqlEvent`, gqlEvent)
        emitterWorkerServiceInst.emitUserWatchRemoteEvent(gqlEvent)
        break
      }
      default: {
        console.debug(`CORE: $$$$ GQL SUBSCRIPTION GQL EVENT IN (UNHANDLED EVENT SUBTYPE!!!!)$$$$ gqlEvent`, gqlEvent)
      }
    }
  }

  triggerSubscription = async (emitData: any) => {
    // console.debug(`CORE VERBOSE: $$$$ TRIGGER GQL SUBSCRIPTION $$$$ params`, emitData)
    // gqlAPI.gqlAPITriggerSubscription({
    //   eid: emitData.eid,
    //   object: emitData.object,
    //   subType: emitData.type,
    //   instanceId: emitData.instanceId,
    //   stateName: emitData.stateName
    // })
  }
}

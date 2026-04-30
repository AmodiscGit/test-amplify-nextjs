//Accessed as a worker service from s48WorkerServices/workerServices
//So to use:
// import { emitterWorkerService, emitterSubscriberWorkerService } from 'src/s48/Core/s48WorkerServices/workerServices'

import { cacheInstance } from '../s48Caching/cache'
import { appObjectDataEmitter } from './emitterInstances'
import { appUserEmitter } from './emitterInstances'
import { clearObjectFromCache } from '../s48Caching/generalObjectCache'

export class EmitterWorkerService {
  logging: Boolean
  private emitCache: ReturnType<typeof cacheInstance>
  // Tracks recent local object version ids to suppress immediate remote echoes
  private recentLocalObjectVidCache: ReturnType<typeof cacheInstance>
  disableLocalEmits: Boolean
  disableRemoteEmits: Boolean
  private stats: {
    localObjectEdits: number
    remoteObjectEdits: number
    remoteSuppressed: number
    userLocalWatch: number
    userRemoteWatch: number
  }

  constructor(enableLog: Boolean) {
    console.debug('@@@@@ CORE EMMITTER: >>>>> EmitterWorkerService singleton created >>>>>')
    this.logging = enableLog ?? true
    this.emitCache = cacheInstance(5000, 'emitIdCache')
    this.recentLocalObjectVidCache = cacheInstance(5000, 'recentLocalObjVidCache')
    this.disableLocalEmits = false
    this.disableRemoteEmits = false
    this.stats = {
      localObjectEdits: 0,
      remoteObjectEdits: 0,
      remoteSuppressed: 0,
      userLocalWatch: 0,
      userRemoteWatch: 0
    }
  }

  public emitLocalAppEvent(message: string, target: string, params: any): void {
    try {
      const eid = new Date().getTime().toString()
      const emitParams = { eid: eid, message: message, target: target, params: params }
      this.emitCache.set(emitParams.eid, 'Local app event', 6000)
      console.debug('@@@@@ CORE EMMITTER: >>>>> EmitterWorkerService emitLocalAppEvent TARGET:', target)
      appObjectDataEmitter.emit('appEvent', emitParams)
    } catch (error) {
      console.error(`@@@@@ CORE EMMITTER:Error in emitterWorkerService emitLocalAppEvent`, error.message)
    }
  }

  public emitObjectLocalEditEvent(
    object: any,
    message: string = 'Object edited',
    emitData: { instanceId: string; stateName: string },
    type: string = 'edit'
  ): void {
    try {
      if (this.disableLocalEmits === false) {
        console.debug(`@@@@@ CORE EMMITTER: emitObjectLocalEditEvent for object`, {
          vid: object.vid,
          props: object.props
        })

        const emitParams = this.createEmitParams(object, message, type, 'local')
        // Cache eid for potential duplication guarding (legacy) and separately the obId:vid tuple
        this.emitCache.set(emitParams.eid, 'local obj edit', 60000)
        if (object?.obId && object?.vid) {
          const key = `${object.obId}:${object.vid}`
          // Keep a very short TTL: if a remote echo arrives within this window we suppress
          this.recentLocalObjectVidCache.set(key, 'local obj vid', 8000)
        }

        appObjectDataEmitter.emit('objectEditEvent', emitParams)
        console.debug(`@@@@@ CORE EMMITTER: emitObjectLocalEditEvent emmitted`, emitParams)
        this.stats.localObjectEdits++
        //this.logEmit('objectEditEvent', emitParams)
        //console.log(`CORE: emitCache`, this.emitCache.list)
      } else {
        console.warn(`@@@@@ CORE EMMITTER: Local emits are disabled`)
      }
    } catch (error) {
      console.error(`@@@@@ CORE EMMITTER: Error in emitterWorkerService emitObjectLocalEditEvent`, error.message)
    }
  }

  public emitObjectLocalArchiveEvent(
    obId: any,
    message: string = 'Object archived',
    emitData: { instanceId: string; stateName: string },
    type: string = 'archive'
  ): void {
    try {
      if (this.disableLocalEmits === false) {
        //console.debug(`@@@@@ CORE EMMITTER: emitObjectLocalEditEvent for object`, object)
        const emitParams = this.createEmitParams({ obId }, message, type, 'local')
        this.emitCache.set(emitParams.eid, 'local obj archive', 60000)
        appObjectDataEmitter.emit('objectEditEvent', emitParams)
        console.debug(`@@@@@ CORE EMMITTER: emitObjectLocalEditEvent ARCHIVE emmitted`, emitParams)
        //this.logEmit('objectEditEvent', emitParams)
        //console.log(`CORE: emitCache`, this.emitCache.list)
      } else {
        console.warn(`@@@@@ CORE EMMITTER: Local emits are disabled`)
      }
    } catch (error) {
      console.error(
        `@@@@@ CORE EMMITTER: Error in emitterWorkerService ARCHIVE emitObjectLocalEditEvent`,
        error.message
      )
    }
  }

  public emitObjectRemoteEditEvent(gqlSubscriptionEvent: any): void {
    try {
      const localOriginEid = this.emitCache.get(gqlSubscriptionEvent.eid)
      let suppressed = false
      if (localOriginEid) {
        suppressed = true
      } else {
        // Additional suppression check by obId:vid tuple
        const key = `${gqlSubscriptionEvent?.obId ?? ''}:${gqlSubscriptionEvent?.vid ?? ''}`
        const recentLocal = this.recentLocalObjectVidCache.get(key)
        if (recentLocal) suppressed = true
      }
      if (!suppressed) {
        console.debug(`@@@@@ CORE EMMITTER:  INCOMING GQL SUBSCRIPTION ACTIONING`, gqlSubscriptionEvent)
        const event = { ...gqlSubscriptionEvent }
        event['type'] = gqlSubscriptionEvent?.subType
        event['message'] = 'Object edited remotely'
        event['scope'] = 'remote'
        if (event.obId) {
          clearObjectFromCache(event.obId)
        }

        if (this.disableRemoteEmits === false) {
          appObjectDataEmitter.emit('objectRemoteEditEvent', event)
          this.logEmit('objectRemoteEditEvent', event)
          this.stats.remoteObjectEdits++
        } else {
          console.warn(`@@@@@ CORE EMMITTER: Remote emits are disabled`)
        }
      } else {
        console.debug(
          `@@@@@ CORE EMMITTER: INCOMING GQL objectRemoteEditEvent SUPPRESSED (eid:${gqlSubscriptionEvent.eid} obId:${gqlSubscriptionEvent?.obId} vid:${gqlSubscriptionEvent?.vid})`
        )
        this.stats.remoteSuppressed++
      }
    } catch (error) {
      console.error(`@@@@@ CORE EMMITTER: Error in emitterWorkerService emitObjectRemoteEditEvent`, error.message)
    }
  }

  public emitUserWatchLocalEvent(
    object: any,
    message: string = 'User is watching the  object',
    type: string = 'watch',
    emitData: { instanceId: string; stateName: string }
  ): void {
    try {
      if (this.disableLocalEmits === false) {
        console.debug(`@@@@@ CORE EMMITTER:: userLocalWatchEvent for obId`, object)
        const emitParams = this.createEmitParams(object, message, type, 'local')
        console.debug(`@@@@@ CORE EMMITTER:: userLocalWatchEvent generated emitParams`, emitParams)
        this.emitCache.set(emitParams.eid, 'local user watch', 60000)
        appUserEmitter.emit('userLocalWatchEvent', emitParams)
        this.stats.userLocalWatch++
      } else {
        console.warn(`@@@@@ CORE EMMITTER:: Local emits are disabled`)
      }
    } catch (error) {
      console.error(`@@@@@ CORE EMMITTER:Error in emitterWorkerService emitUserWatchEvent`, error.message)
    }
  }

  public emitUserWatchRemoteEvent(gqlSubscriptionEvent: any): void {
    try {
      const localOriginEid = this.emitCache.get(gqlSubscriptionEvent.eid)
      //console.log(`@@@@@ CORE: LOCAL EID CACHE RESULT`, localOriginEid)
      if (!localOriginEid) {
        const event = { ...gqlSubscriptionEvent }
        event['type'] = gqlSubscriptionEvent?.subType
        //event['message'] = 'uer'
        event['scope'] = 'remote'
        console.debug(`@@@@@ CORE EMMITTER:: userRemoteWatchEvent`, event)
        if (this.disableRemoteEmits === false) {
          appUserEmitter.emit('userRemoteWatchEvent', event)
          //this.logEmit('userRemoteWatchEvent', event)
          this.stats.userRemoteWatch++
        } else {
          console.warn(`@@@@@ CORE EMMITTER:: Remote emits are disabled`)
        }
      } else {
        console.debug(
          `@@@@@ CORE EMMITTER: INCOMING GQL REMOTE EMIT userRemoteWatchEvent DISCARDED DUE TO LOCAL ORIGIN EID (${gqlSubscriptionEvent.eid})`
        )
      }
    } catch (error) {
      console.error(`@@@@@ CORE EMMITTER:Error in emitterWorkerService emitObjectRemoteEditEvent`, error.message)
    }
  }

  public emitAppMessage(messageEvent: any): void {
    console.debug(`@@@@@ CORE EMMITTER: APP MESSAGE`, messageEvent)
  }

  private logEmit(name: string, params: any) {
    if (this.logging) {
      console.debug(
        `@@@@@ CORE EMMITTER: ${name}/${params?.eid} @@@@@  type:${params?.type} || stateName:${
          params?.stateName
        } || object:${params?.object?.objName ?? ''} / ${params?.object?.obId}`,
        params
      )
    }
  }

  private createEmitParams(object: any, message: string, type: string, scope: string) {
    // Always generate a unique EID (do not reuse object version id) to avoid suppressing legitimate remote enrichments
    const eid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    return {
      eid: eid,
      object: object,
      type: type,
      scope: scope ?? 'local',
      message: message,
      originalVid: object?.vid
      // instanceId: emitData?.instanceId,
      // stateName: emitData?.stateName
    }
  }

  public getStats() {
    return { ...this.stats }
  }
}

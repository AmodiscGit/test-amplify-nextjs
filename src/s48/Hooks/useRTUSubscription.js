import { useEffect } from 'react'
import { emitterObjectSubscriberWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'

/**
 * Real-time update subscription hook (framework-level).
 * Subscribes to object-related events coming from the worker service and
 * forwards them to the provided callbacks.
 *
 * @param {Object} params
 * @param {(data:any)=>void} [params.onObjectEditEvent]
 * @param {(data:any)=>void} [params.onObjectRemoteEditEvent]
 * @param {(data:any)=>void} [params.onUserRemoteWatchEvent]
 */
export default function useRTUSubscription({ onObjectEditEvent, onObjectRemoteEditEvent, onUserRemoteWatchEvent }) {
  useEffect(() => {
    const subscriber = {
      objectEditEvent(emitData) {
        if (onObjectEditEvent) onObjectEditEvent(emitData)
      },
      objectRemoteEditEvent(emitData) {
        if (onObjectRemoteEditEvent) onObjectRemoteEditEvent(emitData)
      },
      userRemoteWatchEvent(emitData) {
        if (onUserRemoteWatchEvent) onUserRemoteWatchEvent(emitData)
      }
    }

    // Register
    try {
      // console.log('RTU: addListener')
      emitterObjectSubscriberWorkerServiceInst.addListener(subscriber)
    } catch (e) {
      // no-op
    }

    // Cleanup
    return () => {
      try {
        // console.log('RTU: removeListener')
        emitterObjectSubscriberWorkerServiceInst.removeListener(subscriber)
      } catch (e) {
        // no-op
      }
    }
  }, [onObjectEditEvent, onObjectRemoteEditEvent, onUserRemoteWatchEvent])
}

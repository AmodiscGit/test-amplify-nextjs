import { useEffect } from 'react'
import { appObjectDataEmitter } from 'src/s48/Core/s48Emitters/emitterInstances'

const EventSubscriber = ({ eventName, handler, target }) => {
  const eventKey = eventName ?? 'appEvent'
  useEffect(() => {
    // Enhanced handler to filter by target
    //console.log('EventSubscriber', target)
    const filteredHandler = event => {
      if (event.target === target) {
        handler(event)
      }
    }

    // Subscribe to the 'appEvent' with the filtered handler
    appObjectDataEmitter.on(eventKey, filteredHandler)

    // Cleanup subscription on unmount
    return () => {
      appObjectDataEmitter.off(eventKey, filteredHandler)
    }
  }, [handler, target])

  // Non-visual component returns null
  return null
}

export default EventSubscriber

// // Export the event emitter for triggering events
// export { eventEmitter };

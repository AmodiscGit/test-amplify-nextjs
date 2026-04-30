const enableLogging = false
const enableVerboseLogging = false
const enableDebugLogging = true

export const log = (message, object) => { if (enableLogging === true) { console.log(`STORE: ${message}`, object) } }

export const logv = (message, object) => { if (enableVerboseLogging === true) { console.log(`STORE: ${message}`, object) } }

export const logd = (message, object) => { if (enableDebugLogging === true) { console.log(`>>> STORE DEBUG: ${message}`, object) } }

export const loge = (message, object) => { console.error(`STORE ERROR: ${message}`, object) }



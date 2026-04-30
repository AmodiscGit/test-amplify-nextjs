
import chalk from 'chalk'
const enableLogging = false
const enableVerboseLogging = false
const enableDebugLogging = true

export const log = (midName, message, object) => { if (enableLogging === true) { console.log(`STORE MID: ${midName}: ${message}`, object) } }

export const logv = (midName, message, object) => { if (enableVerboseLogging === true) { console.log(`STORE MID: ${midName}: ${message}`, object) } }

export const logd = (midName, message, object) => { if (enableDebugLogging === true) { console.log(chalk.whiteBright.bgBlue(`STORE MID DEBUG: ${midName}: ${message}`), object) } }

export const logw = (midName, message, object) => { console.warn(`STORE MID: ${midName}: ${message}`, object) }

export const loge = (midName, message, object) => { console.error(chalk.bgRed(`STORE MID: ${midName}: ${message}`, object)) }

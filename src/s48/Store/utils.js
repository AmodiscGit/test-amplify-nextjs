// Shared utilities for s48 Store and Middleware after consolidation.
import chalk from 'chalk'

const enableLogging = false
const enableVerboseLogging = false
const enableDebugLogging = true

export const log = (scope, message, object) => {
  if (enableLogging === true) {
    console.log(`STORE: ${scope}: ${message}`, object)
  }
}

export const logv = (scope, message, object) => {
  if (enableVerboseLogging === true) {
    console.log(`STORE: ${scope}: ${message}`, object)
  }
}

export const logd = (scope, message, object) => {
  if (enableDebugLogging === true) {
    console.log(chalk.whiteBright.bgBlue(`STORE DEBUG: ${scope}: ${message}`), object)
  }
}

export const logw = (scope, message, object) => {
  console.warn(`STORE: ${scope}: ${message}`, object)
}

export const loge = (scope, message, object) => {
  console.error(chalk.bgRed(`STORE: ${scope}: ${message}`, object))
}

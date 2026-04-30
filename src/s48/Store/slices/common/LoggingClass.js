import chalk from 'chalk'

export class LoggingClass {
  constructor({
    prefix = 'STORE',
    textColor, // Expected to be a Chalk function (e.g., chalk.black)
    bgColor, // Expected to be a Chalk function (e.g., chalk.bgBlueBright)
    enableLogging = false,
    enableVerboseLogging = false,
    enableDebugLogging = true
  } = {}) {
    this.prefix = prefix
    this.textColor = textColor
    this.bgColor = bgColor
    this.enableLogging = enableLogging
    this.enableVerboseLogging = enableVerboseLogging
    this.enableDebugging = enableDebugLogging
  }

  // Compose the provided Chalk functions to style messages.
  applyStyle(message) {
    // Applying textColor first then bgColor works because Chalk functions are chainable.
    return this.bgColor(this.textColor(message))
  }

  standard = (message, object) => {
    if (this.enableLogging) {
      console.log(this.applyStyle(`ℹ️ STORE: ${this.prefix}: ${message}`), object)
    }
  }

  verbose = (message, object) => {
    if (this.enableVerboseLogging) {
      console.log(this.applyStyle(`💬 STORE: ${this.prefix} VERBOSE: ${message}`), object)
    }
  }

  debug = (message, object) => {
    if (this.enableDebugging) {
      console.log(this.applyStyle(`🐛 STORE: ${this.prefix} DEBUG: ${message}`), object)
    }
  }

  error = (message, object) => {
    // For errors, you can choose a different style.
    console.log(chalk.red.bold(`🚫 STORE: ${this.prefix} ERROR: There was an error. See Errors. ${message}`), object)
    console.error(chalk.red.bold(`🚫 STORE: ${this.prefix} ERROR: ${message}`), object)
  }
}

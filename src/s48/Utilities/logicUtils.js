import jsonLogic from 'json-logic-js'

//https://jsonlogic.com/operations.html#if
//use this to calculate values///
//maths or string concat
//visible non vis
//persist / not persist

export const runLogic = (expression, data) => {
  if (expression !== '{}') {
    //console.log('####### logic', { expression, data })
    let parsedLogic = null
    try {
      parsedLogic = JSON.parse(expression)
    } catch (error) {
      parsedLogic = expression
    }

    // Step 1: Convert the parsed logic into a string for processing.
    const logicString = JSON.stringify(parsedLogic)

    // Step 2: Replace variable placeholders (e.g. ${data.property}) with actual values from the data object.
    const replacedString = logicString.replace(/\$\{([^}]+)\}/g, (_, path) => {
      // Step 2a: Split the path on '.' to traverse through nested properties in the data object.
      const keys = path.split('.')

      // Step 2b: Use reduce to traverse and retrieve the nested value.
      const value = keys.reduce((acc, key) => acc?.[key], data)

      // Step 2c: Replace with the value, manually escaping strings.
      if (typeof value === 'string') {
        // Manually escape double quotes and backslashes in the string
        //console.log('####### value is string so escape', value)
        return `\\"${value}\\"` // Wrap the escaped string in double quotes
      }
      return value !== undefined ? value : 'null' // Return the value or 'null' if not found
    })

    //console.log('####### replacedString', replacedString)
    // Step 3: Convert the replaced string back into a JSON object.
    let resolvedLogic = null
    try {
      resolvedLogic = JSON.parse(replacedString)
    } catch (error) {
      console.error('Error parsing replacedString into JSON:', error.message)
      return null
    }

    //console.log('####### resolvedLogic', resolvedLogic)

    try {
      resolvedLogic = JSON.parse(resolvedLogic)
    } catch (error) {}

    let result = null
    try {
      // Pass both the resolved logic and the data context to jsonLogic.apply
      result = jsonLogic.apply(resolvedLogic, data)
    } catch (error) {
      console.error(`Calc error ${resolvedLogic}`, error.message)
    }

    if (typeof result === 'number' && (isNaN(result) || result === Infinity || result === -Infinity)) {
      result = '---'
    }
    //console.log('####### result', result)
    return result
  } else {
    return null
  }
}

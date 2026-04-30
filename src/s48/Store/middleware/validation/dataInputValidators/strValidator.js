export const validateString = (value, rules) => {
  //console.log(`VALIDATION STR`, value)
  const messages = []
  try {
    if (typeof value !== 'string' && value) {
      messages.push(rules.type.message)
    } else {
      if (rules.charlength) {
        const minLen = rules.charlength.min || 0
        const maxLen = rules.charlength.max || Infinity
        if (!(value.length >= minLen && value.length <= maxLen)) {
          messages.push(rules.charlength.message)
        }
      }

      if (rules?.regex?.pattern) {
        //console.log(`VALIDATION STR regex`, { regex: rules.regex, value: value })
        if (rules?.regex?.allowEmpty === true && !value) {
          // skip
          console.log(`======= ALLOW EMPTY`)
        } else {
          try {
            let raw = rules.regex.pattern
            let m = raw.match(/^\/(.+)\/([gimsuy]*)$/)
            let finalPattern = m ? m[1] : raw
            let flags = m ? m[2] : ''

            // Replace double backslashes with single backslashes for valid regex
            finalPattern = finalPattern.replace(/\\\\/g, '\\')

            //console.log('regex finalPattern', finalPattern)
            let pattern = new RegExp(finalPattern, flags)

            if (!pattern.test(value)) {
              //console.log('regex validation failed', rules.regex.message)
              messages.push(rules.regex.message)
            }
          } catch (error) {
            console.error('String regex validation failed', error.message)
          }
        }
      }
    }

    return messages
  } catch (error) {
    return []
  }
}

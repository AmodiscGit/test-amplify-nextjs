export const validateNumber = (value, rules) => {
  const messages = []
  const numValue = parseFloat(value)
  //console.log(`Validate number`, value, rules, numValue)
  if (isNaN(numValue) && value) {
    messages.push(rules.type.message)
  } else {
    if (rules?.greaterthan && numValue <= rules?.greaterthan?.value) {
      messages.push(rules.greaterthan.message)
    }

    if (rules?.lessthan && numValue >= rules?.lessthan?.value) {
      messages.push(rules.lessthan.message)
    }

    if (rules?.range) {
      //console.log("NUM validation range...", rules.range)
      const minRange = rules.range.min || -Infinity
      const maxRange = rules.range.max || Infinity
      if (!(numValue >= minRange && numValue <= maxRange)) {
        messages.push(rules.range.message)
      }
    }
  }

  return messages
}

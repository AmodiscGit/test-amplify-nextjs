export const validateBoolean = (value, rules) => {
  //MANDATORY
  //console.log(`validateBoolean valuein`, value)
  //console.log(`validateBoolean rules`, value, rules)
  const messages = [];
  try {
    if (rules?.mandatory) {
      if (value === undefined || value === null) {
        messages.push(rules.mandatory.message);
      }
    }
    if (rules.value) {
      // console.log(`>>> there is a rule for value`, value)
      if (value === 'true') {
        //console.log(`>>> value in is true`)
        if (rules.value.checked === false) {
          messages.push(rules.value.message);
        }
      }
      if (value === 'false') {
        //console.log(`>>> value in is false`)
        if (rules.value.checked === true) {
          messages.push(rules.value.message);
        }
      }
    }
  }
  catch (error) {

  }

  return messages;
}



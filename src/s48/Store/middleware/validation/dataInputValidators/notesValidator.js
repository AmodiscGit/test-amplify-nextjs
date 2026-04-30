import chalk from "chalk";

const logValidationDebug = (prop, message, object) => {
  if (prop?.validation?.debug === true) {
    console.log(chalk.whiteBright.bgGray(`@@@ PROP VALIDATION: ${prop.key}. ${message}`), object)
  }
}

export const validateNotes = (validationRules, appState, propMetadata) => {
  const messages = [];
  if (propMetadata.readonly === true) {
    logValidationDebug(propMetadata, `Return valid as is read only`)
    return []
  }

  try {
    if (validationRules.mandatory) {
      const notes = appState.notes[propMetadata.key]
      if (!notes || !notes.length) {
        logValidationDebug(propMetadata, `Setting as invalid as there are no notes`)
        messages.push(validationRules.mandatory.message);
      } else if (notes[0]) {
        logValidationDebug(propMetadata, `There are notes... note: ${notes[0].updatedAt} object: ${appState.formObject.updatedAt}`)
        if (notes[0].updatedAt < appState.formObject.updatedAt) {
          logValidationDebug(propMetadata, `Setting as invalid as there is no note more recent`)
          messages.push(validationRules.mandatory.message);
        }
      }
    }
    return messages;
  } catch (error) {
    logValidationDebug(propMetadata, `VALIDATION ERROR (Will return valid)`, error.message)
    return []
  }

}
